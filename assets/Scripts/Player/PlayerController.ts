import { _decorator, Component, Node, RigidBody2D, Vec2, Prefab } from "cc";
import { GroundChecker } from "./GroundChecker";
import { AnimState, PlayerAnimator } from "./PlayerAnimator";
import {
  PlayerStateId,
  IPlayerState,
  createPlayerStates,
} from "./PlayerStates";
import { PlayerJumpModel } from "./PlayerJumpModel";
import { JumpBoostManager } from "../Interactive/JumpBoostManager";

const { ccclass, property } = _decorator;

@ccclass("PlayerController")
export class PlayerController extends Component {
  // Singleton
  public static instance: PlayerController | null = null;

  // Inspector: movement
  @property
  moveSpeed: number = 15; //15

  @property
  jumpVelocity: number = 35; //35

  @property
  coyoteTime: number = 0.1;

  @property
  jumpBufferTime: number = 0.12;

  @property
  fallVelocityThreshold: number = -0.5;

  // Inspector: component references
  @property(GroundChecker)
  groundChecker: GroundChecker | null = null;

  @property(PlayerAnimator)
  animator: PlayerAnimator | null = null;

  @property(Prefab)
  dieEffect: Prefab | null = null;

  // Inspector: visual root used for left/right flip (defaults to this.node)
  @property(Node)
  visualRoot: Node | null = null;

  // Runtime: movement/physics
  private _rb: RigidBody2D = null!;
  private _moveInput: number = 0;
  private _grounded: boolean = false;
  private _facing: -1 | 1 = 1;

  // Runtime: jump model and buffs
  private _jumpModel = new PlayerJumpModel();
  private _hasJumpBoost: boolean = false;
  private _isJumpLockedByPot: boolean = false;

  // Runtime: state machine
  private _states: Record<PlayerStateId, IPlayerState> = Object.create(null);
  private _currentState: IPlayerState = null!;

  // Exposed runtime state
  get isDead(): boolean {
    return this._currentState === this._states[PlayerStateId.Die];
  }

  get hasJumpBoost(): boolean {
    return this._hasJumpBoost;
  }

  get isJumpLockedByPot(): boolean {
    return this._isJumpLockedByPot;
  }

  set hasJumpBoost(value: boolean) {
    this._hasJumpBoost = value;
  }

  get rb(): RigidBody2D {
    return this._rb;
  }

  get moveInput(): number {
    return this._moveInput;
  }

  get hasMoveInput(): boolean {
    return Math.abs(this._moveInput) > 0;
  }

  get isGrounded(): boolean {
    return this._grounded;
  }

  get verticalVelocity(): number {
    return this._rb?.linearVelocity.y ?? 0;
  }

  get shouldEnterFallStateFromGroundMovement(): boolean {
    return (
      !this._grounded && this.verticalVelocity <= this.fallVelocityThreshold
    );
  }

  // Lifecycle
  onLoad(): void {
    PlayerController.instance = this;
    this._rb = this.getComponent(RigidBody2D)!;
    if (!this.groundChecker) {
      this.groundChecker = this.getComponent(GroundChecker);
    }
    if (!this.animator) {
      this.animator = this.getComponent(PlayerAnimator);
    }
    if (!this.visualRoot) {
      this.visualRoot = this.node;
    }

    this._states = createPlayerStates(this);
    this._currentState = this._states[PlayerStateId.Idle];
  }

  start(): void {
    this.refreshGrounded();

    const initialState = this.getInitialState();
    this._currentState = this._states[initialState];
    this._currentState.enter();
    this.syncAnimationByState(initialState);
  }

  update(dt: number): void {
    this.refreshGrounded();
    this.updateTimers(dt);
    this._currentState.update(dt);
  }

  // Public API: input/actions
  die(): void {
    if (this._currentState === this._states[PlayerStateId.Die]) {
      return;
    }
    this.changeState(PlayerStateId.Die);
  }

  setMoveInput(direction: number): void {
    if (this.isDead) {
      return;
    }

    const normalized: -1 | 0 | 1 = direction < 0 ? -1 : direction > 0 ? 1 : 0;
    this._moveInput = normalized;

    if (normalized !== 0) {
      this.updateFacing(normalized);
    }
  }

  bufferJump(): void {
    if (this.isDead) {
      return;
    }

    if (this._isJumpLockedByPot) {
      return;
    }

    this._jumpModel.bufferJump(this.jumpBufferTime);
  }

  setJumpLockedByPot(locked: boolean): void {
    this._isJumpLockedByPot = locked;
    if (locked) {
      console.log("jumplock has called");
      this._jumpModel.consumeJump();
    }
  }

  // Public API: state/movement hooks used by states
  changeState(name: PlayerStateId): void {
    const next = this._states[name];
    if (!next || next === this._currentState) {
      return;
    }

    this._currentState.exit();
    this._currentState = next;
    this._currentState.enter();
    this.syncAnimationByState(name);
  }

  applyHorizontalMovement(direction: number): void {
    if (!this._rb) {
      return;
    }

    const velocity = this._rb.linearVelocity;
    const targetX = direction * this.moveSpeed;
    this._rb.linearVelocity = new Vec2(targetX, velocity.y);

    if (direction !== 0) {
      this.updateFacing(direction < 0 ? -1 : 1);
    }
  }

  tryStartJump(): boolean {
    if (this._isJumpLockedByPot) {
      return false;
    }

    if (this._jumpModel.canStartJump()) {
      this.changeState(PlayerStateId.Jump);
      return true;
    }

    return false;
  }

  startJumpImpulse(): void {
    if (!this._rb) {
      return;
    }

    const velocity = this._rb.linearVelocity;

    // Check if jump boost is active and double force
    let jumpForce = this.jumpVelocity;
    if (this._hasJumpBoost) {
      jumpForce *= 1.5;
      this._hasJumpBoost = false;

      // Notify UI to hide
      if (JumpBoostManager.instance) {
        JumpBoostManager.instance.onJumpBoostUsed();
      }
    }

    this._rb.linearVelocity = new Vec2(velocity.x, jumpForce);
    this._jumpModel.consumeJump();
  }

  private refreshGrounded(): void {
    if (this.groundChecker) {
      this.groundChecker.refreshGroundedByRaycast();
      this._grounded = this.groundChecker.isGrounded;
      return;
    }

    this._grounded = false;
  }

  private updateTimers(dt: number): void {
    this._jumpModel.update(dt, this._grounded, this.coyoteTime);
  }

  private getInitialState(): PlayerStateId {
    if (this.shouldEnterFallStateFromGroundMovement) {
      return PlayerStateId.Fall;
    }

    return this.hasMoveInput ? PlayerStateId.Run : PlayerStateId.Idle;
  }

  private syncAnimationByState(state: PlayerStateId): void {
    if (!this.animator) {
      return;
    }

    const animStateByPlayerState: Record<PlayerStateId, AnimState> = {
      [PlayerStateId.Idle]: "PlayerIdle",
      [PlayerStateId.Run]: "PlayerWalk",
      [PlayerStateId.Jump]: "PlayerJump",
      [PlayerStateId.Fall]: "PlayerFall",
      [PlayerStateId.Die]: "PlayerGameOver",
    };

    this.animator.play(animStateByPlayerState[state]);
  }

  private updateFacing(nextFacing: -1 | 1): void {
    if (this._facing === nextFacing || !this.visualRoot) {
      return;
    }

    this._facing = nextFacing;
    const scale = this.visualRoot.scale;
    this.visualRoot.setScale(
      Math.abs(scale.x) * this._facing,
      scale.y,
      scale.z,
    );
  }
}
