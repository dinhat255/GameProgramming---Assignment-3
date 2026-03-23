import {
  _decorator,
  Component,
  BoxCollider2D,
  PhysicsSystem2D,
  Vec2,
  ERaycast2DType,
} from "cc";
const { ccclass, property } = _decorator;

@ccclass("GroundChecker")
export class GroundChecker extends Component {
  @property groundCheckDistance: number = 24;
  @property sideRayOffsetRatio: number = 0.5;
  @property rayStartLift: number = 2;

  private _collider: BoxCollider2D = null!;
  private _isGrounded: boolean = false;

  get isGrounded(): boolean {
    return this._isGrounded;
  }

  onLoad() {
    this._collider = this.getComponent(BoxCollider2D)!;
  }

  refreshGroundedByRaycast() {
    if (!this._collider) {
      this._isGrounded = false;
      return;
    }

    const prevGrounded = this._isGrounded;

    const aabb = this._collider.worldAABB;
    const centerX = aabb.x + aabb.width / 2;
    const footY = aabb.y + this.rayStartLift;
    const sideOffset = aabb.width * this.sideRayOffsetRatio;

    const leftStart = new Vec2(centerX - sideOffset, footY);
    const leftEnd = new Vec2(leftStart.x, footY - this.groundCheckDistance);

    const centerStart = new Vec2(centerX, footY);
    const centerEnd = new Vec2(centerStart.x, footY - this.groundCheckDistance);

    const rightStart = new Vec2(centerX + sideOffset, footY);
    const rightEnd = new Vec2(rightStart.x, footY - this.groundCheckDistance);

    const hasLeftHit = this.hasRayHit(leftStart, leftEnd);
    const hasCenterHit = this.hasRayHit(centerStart, centerEnd);
    const hasRightHit = this.hasRayHit(rightStart, rightEnd);

    this._isGrounded = hasLeftHit || hasCenterHit || hasRightHit;

    // if (prevGrounded !== this._isGrounded) {
    //   console.log(
    //     `[GroundChecker] ${this._isGrounded ? "CHAM_DAT" : "KHONG_CHAM_DAT"} | L/C/R=${hasLeftHit}/${hasCenterHit}/${hasRightHit}`,
    //   );
    // }
  }

  private hasRayHit(start: Vec2, end: Vec2): boolean {
    const results = PhysicsSystem2D.instance.raycast(
      start,
      end,
      ERaycast2DType.All,
      0xffffffff,
    );

    for (const result of results) {
      if (!result.collider.sensor) {
        return true;
      }
    }

    return false;
  }
}
