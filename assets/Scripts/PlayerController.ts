import {
  _decorator,
  Component,
  RigidBody2D,
  Vec2,
  input,
  Input,
  EventKeyboard,
  KeyCode,
  Collider2D,
  Contact2DType,
} from "cc";
const { ccclass, property } = _decorator;

@ccclass("PlayerController")
export class PlayerController extends Component {
  @property speed: number = 30;
  @property jumpForce: number = 20;

  private _rb: RigidBody2D = null!;
  private _moveX: number = 0;
  private _canJump: boolean = false;
  private _keyLeft: boolean = false;
  private _keyRight: boolean = false;

  onLoad() {
    this._rb = this.getComponent(RigidBody2D)!;
    input.on(Input.EventType.KEY_DOWN, (e) => this.onKeyDown(e), this);
    input.on(Input.EventType.KEY_UP, (e) => this.onKeyUp(e), this);

    const collider = this.getComponent(Collider2D);
    if (collider) {
      collider.on(
        Contact2DType.BEGIN_CONTACT,
        () => {
          this._canJump = true;
        },
        this,
      );
    }
  }

  onKeyDown(event: EventKeyboard) {
    if (event.keyCode === KeyCode.KEY_A) this._keyLeft = true;
    if (event.keyCode === KeyCode.KEY_D) this._keyRight = true;

    if (event.keyCode === KeyCode.SPACE && this._canJump) {
      const vel = this._rb.linearVelocity;
      this._rb.linearVelocity = new Vec2(vel.x, this.jumpForce);
      this._canJump = false;
    }
  }

  onKeyUp(event: EventKeyboard) {
    if (event.keyCode === KeyCode.KEY_A) this._keyLeft = false;
    if (event.keyCode === KeyCode.KEY_D) this._keyRight = false;
  }

  update(dt: number) {
    if (this._keyLeft && !this._keyRight) this._moveX = -1;
    else if (this._keyRight && !this._keyLeft) this._moveX = 1;
    else this._moveX = 0;

    const vel = this._rb.linearVelocity;
    this._rb.linearVelocity = new Vec2(this._moveX * this.speed, vel.y);
  }
}
