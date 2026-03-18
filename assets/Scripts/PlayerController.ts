import {
  _decorator,
  Component,
  RigidBody2D,
  Vec2,
  input,
  Input,
  EventKeyboard,
  KeyCode,
} from "cc";
const { ccclass, property } = _decorator;

type GroundCheckerLike = Component & {
  isGrounded: boolean;
  refreshGroundedByRaycast: () => void;
};

@ccclass("PlayerController")
export class PlayerController extends Component {
  @property speed: number = 15;
  @property jumpForce: number = 220;
  @property jumpMoveLockTime: number = 0.06;

  private _rb: RigidBody2D = null!;
  private _groundChecker: GroundCheckerLike = null!;
  private _moveX: number = 0;
  private _keyLeft: boolean = false;
  private _keyRight: boolean = false;
  private _airInputUsed: boolean = false;
  private _airMoveX: number = 0;
  private _airVelocityApplied: boolean = false;
  private _jumpMoveLockTimer: number = 0;

  onLoad() {
    this._rb = this.getComponent(RigidBody2D)!;
    this._groundChecker =
      (this.getComponent("GroundChecker") as GroundCheckerLike) ||
      (this.addComponent("GroundChecker") as GroundCheckerLike);

    input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
  }

  onDestroy() {
    input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
  }

  onKeyDown(event: EventKeyboard) {
    this._groundChecker.refreshGroundedByRaycast();
    const isGrounded = this._groundChecker.isGrounded;

    if (
      event.keyCode === KeyCode.KEY_A ||
      event.keyCode === KeyCode.ARROW_LEFT
    ) {
      this._keyLeft = true;
      this._keyRight = false;

      if (!isGrounded && !this._airInputUsed) {
        this._airInputUsed = true;
        this._airMoveX = -1;
        this._airVelocityApplied = false;
      }
    }
    if (
      event.keyCode === KeyCode.KEY_D ||
      event.keyCode === KeyCode.ARROW_RIGHT
    ) {
      this._keyRight = true;
      this._keyLeft = false;

      if (!isGrounded && !this._airInputUsed) {
        this._airInputUsed = true;
        this._airMoveX = 1;
        this._airVelocityApplied = false;
      }
    }

    if (
      event.keyCode === KeyCode.SPACE ||
      event.keyCode === KeyCode.KEY_W ||
      event.keyCode === KeyCode.ARROW_UP
    ) {
      this._groundChecker.refreshGroundedByRaycast();
      if (!this._groundChecker.isGrounded) return;

      const vel = this._rb.linearVelocity;
      this._rb.linearVelocity = new Vec2(vel.x, this.jumpForce);
      this._jumpMoveLockTimer = this.jumpMoveLockTime;
    }
  }

  onKeyUp(event: EventKeyboard) {
    if (
      event.keyCode === KeyCode.KEY_A ||
      event.keyCode === KeyCode.ARROW_LEFT
    ) {
      this._keyLeft = false;
    }
    if (
      event.keyCode === KeyCode.KEY_D ||
      event.keyCode === KeyCode.ARROW_RIGHT
    ) {
      this._keyRight = false;
    }
  }

  update(dt: number) {
    this._groundChecker.refreshGroundedByRaycast();
    const isGrounded = this._groundChecker.isGrounded;
    if (isGrounded) {
      this._airInputUsed = false;
      this._airMoveX = 0;
      this._airVelocityApplied = false;
    }

    this._jumpMoveLockTimer = Math.max(0, this._jumpMoveLockTimer - dt);
    this.updateMoveInput(isGrounded);
    this.applyHorizontalMovement(isGrounded);
  }

  private updateMoveInput(isGrounded: boolean) {
    if (!isGrounded) {
      this._moveX = 0;
      return;
    }

    if (this._keyLeft && !this._keyRight) this._moveX = -1;
    else if (this._keyRight && !this._keyLeft) this._moveX = 1;
    else this._moveX = 0;
  }

  private applyHorizontalMovement(isGrounded: boolean) {
    const vel = this._rb.linearVelocity;

    if (isGrounded) {
      const moveX = this._jumpMoveLockTimer > 0 ? 0 : this._moveX;
      this._rb.linearVelocity = new Vec2(moveX * this.speed, vel.y);
      return;
    }

    if (this._jumpMoveLockTimer > 0) {
      this._rb.linearVelocity = new Vec2(0, vel.y);
      return;
    }

    if (this._airInputUsed && !this._airVelocityApplied) {
      this._rb.linearVelocity = new Vec2(this._airMoveX * this.speed, vel.y);
      this._airVelocityApplied = true;
    }
  }
}
