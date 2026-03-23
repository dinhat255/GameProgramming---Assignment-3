import {
  _decorator,
  Component,
  Node,
  input,
  Input,
  EventKeyboard,
  KeyCode,
  RigidBody2D,
  Vec2,
  director,
  Prefab,
  instantiate,
} from "cc";
import { GroundChecker } from "./GroundChecker";
import { AnimState, PlayerAnimator } from "./PlayerAnimator";

import { JumpBoostManager } from "../Interactive/JumpBoostManager";

const { ccclass, property } = _decorator;

enum PlayerStateId {
  Idle = "idle",
  Run = "run",
  Jump = "jump",
  Fall = "fall",
  Die = "die",
}

interface IPlayerState {
  enter(): void;
  update(dt: number): void;
  exit(): void;
}

abstract class PlayerStateBase implements IPlayerState {
  constructor(protected readonly controller: PlayerController) {}
  enter(): void {}
  update(_dt: number): void {}
  exit(): void {}
}

class DieState extends PlayerStateBase {
  private _timer = 0;
  enter(): void {
    // 1. Tắt Physics
    if (this.controller.rb) {
      this.controller.rb.linearVelocity = new Vec2(0, 0);
      this.controller.rb.gravityScale = 0; // Freeze in air
    }

    // 2. Delay để Animation chết kịp chạy
    this.controller.scheduleOnce(() => {
      // Spawn Die Effect
      if (this.controller.dieEffect) {
        const effect = instantiate(this.controller.dieEffect);
        if (this.controller.node.parent) {
          effect.setParent(this.controller.node.parent);
          effect.setPosition(this.controller.node.position);
        }
      }

      // Ẩn hình ảnh Player (để lại hiệu ứng)
      // CHÚ Ý: Nếu visualRoot là chính node Player thì KHÔNG ĐƯỢC tắt active, vì sẽ làm dừng script update
      if (
        this.controller.visualRoot &&
        this.controller.visualRoot !== this.controller.node
      ) {
        this.controller.visualRoot.active = false;
      } else {
        // Nếu không có visualRoot riêng, ta thu nhỏ Player về 0 để ẩn hình ảnh nhưng vẫn giữ script chạy
        this.controller.node.setScale(0, 0, 0);
      }
    }, 0.2);

    this._timer = 1.0; // Wait 1 second before restart
  }

  // ...

  update(dt: number): void {
    this._timer -= dt;
    if (this._timer <= 0) {
      // Reload scene
      director.loadScene(director.getScene().name);
    }
  }
}

class IdleState extends PlayerStateBase {
  update(_dt: number): void {
    this.controller.applyHorizontalMovement(0);

    if (this.controller.tryStartJump()) {
      return;
    }

    if (this.controller.shouldEnterFallStateFromGroundMovement) {
      this.controller.changeState(PlayerStateId.Fall);
      return;
    }

    if (this.controller.hasMoveInput) {
      this.controller.changeState(PlayerStateId.Run);
    }
  }
}

class RunState extends PlayerStateBase {
  update(_dt: number): void {
    this.controller.applyHorizontalMovement(this.controller.moveInput);

    if (this.controller.tryStartJump()) {
      return;
    }

    if (this.controller.shouldEnterFallStateFromGroundMovement) {
      this.controller.changeState(PlayerStateId.Fall);
      return;
    }

    if (!this.controller.hasMoveInput) {
      this.controller.changeState(PlayerStateId.Idle);
    }
  }
}

class JumpState extends PlayerStateBase {
  enter(): void {
    this.controller.startJumpImpulse();
  }

  update(_dt: number): void {
    this.controller.applyHorizontalMovement(this.controller.moveInput);

    if (this.controller.verticalVelocity <= 0) {
      this.controller.changeState(PlayerStateId.Fall);
    }
  }
}

class FallState extends PlayerStateBase {
  update(_dt: number): void {
    this.controller.applyHorizontalMovement(this.controller.moveInput);

    if (this.controller.tryStartJump()) {
      return;
    }

    if (this.controller.isGrounded && this.controller.verticalVelocity <= 1) {
      this.controller.changeState(
        this.controller.hasMoveInput ? PlayerStateId.Run : PlayerStateId.Idle,
      );
    }
  }
}

@ccclass("PlayerController")
export class PlayerController extends Component {
  public static instance: PlayerController | null = null;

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

  @property(GroundChecker)
  groundChecker: GroundChecker | null = null;

  @property(PlayerAnimator)
  animator: PlayerAnimator | null = null;

  @property(Prefab)
  dieEffect: Prefab | null = null;

  // used to set a visual child root to flip (weapon/effects). Defaults to this.node.
  @property(Node)
  visualRoot: Node | null = null;

  private _rb: RigidBody2D = null!;
  private _moveInput: number = 0;
  private _grounded: boolean = false;
  private _facing: -1 | 1 = 1;

  private _coyoteTimer: number = 0;
  private _jumpBufferTimer: number = 0;
  private _hasJumpBoost: boolean = false;

  private _states: Record<PlayerStateId, IPlayerState> = Object.create(null);
  private _currentState: IPlayerState = null!;

  get hasJumpBoost(): boolean {
    return this._hasJumpBoost;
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

    this._states[PlayerStateId.Idle] = new IdleState(this);
    this._states[PlayerStateId.Run] = new RunState(this);
    this._states[PlayerStateId.Jump] = new JumpState(this);
    this._states[PlayerStateId.Fall] = new FallState(this);
    this._states[PlayerStateId.Die] = new DieState(this);
    this._currentState = this._states[PlayerStateId.Idle];
  }

  die(): void {
    if (this._currentState === this._states[PlayerStateId.Die]) {
      return;
    }
    this.changeState(PlayerStateId.Die);
  }

  onEnable(): void {
    input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
  }

  start(): void {
    this.refreshGrounded();

    const initialState = this.getInitialState();
    this._currentState = this._states[initialState];
    this._currentState.enter();
    this.syncAnimationByState(initialState);
  }

  onDisable(): void {
    input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
  }

  update(dt: number): void {
    this.refreshGrounded();
    this.updateTimers(dt);
    this._currentState.update(dt);
  }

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
    if (this._jumpBufferTimer > 0 && this._coyoteTimer > 0) {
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
    this._jumpBufferTimer = 0;
    this._coyoteTimer = 0;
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
    if (this._grounded) {
      this._coyoteTimer = this.coyoteTime;
    } else {
      this._coyoteTimer = Math.max(0, this._coyoteTimer - dt);
    }

    this._jumpBufferTimer = Math.max(0, this._jumpBufferTimer - dt);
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

  private onKeyDown(event: EventKeyboard): void {
    if (this._currentState === this._states[PlayerStateId.Die]) {
      return;
    }

    switch (event.keyCode) {
      case KeyCode.KEY_A:
      case KeyCode.ARROW_LEFT:
        this._moveInput = -1;
        this.updateFacing(-1);
        break;
      case KeyCode.KEY_D:
      case KeyCode.ARROW_RIGHT:
        this._moveInput = 1;
        this.updateFacing(1);
        break;
      case KeyCode.SPACE:
        this._jumpBufferTimer = this.jumpBufferTime;
        break;
    }
  }

  private onKeyUp(event: EventKeyboard): void {
    switch (event.keyCode) {
      case KeyCode.KEY_A:
      case KeyCode.ARROW_LEFT:
        if (this._moveInput < 0) {
          this._moveInput = 0;
        }
        break;
      case KeyCode.KEY_D:
      case KeyCode.ARROW_RIGHT:
        if (this._moveInput > 0) {
          this._moveInput = 0;
        }
        break;
    }
  }
}
