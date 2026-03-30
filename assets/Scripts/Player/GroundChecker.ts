import {
  _decorator,
  Component,
  BoxCollider2D,
  Node,
  PhysicsSystem2D,
  Vec2,
  ERaycast2DType,
  warn,
} from "cc";
const { ccclass, property } = _decorator;

@ccclass("GroundChecker")
export class GroundChecker extends Component {
  private static readonly NON_GROUND_COMPONENT_NAMES = [
    "Hazard",
    "BreakablePot",
  ];

  @property groundCheckDistance: number = 3;
  @property sideRayOffsetRatio: number = 0.5;
  @property rayStartLift: number = 2;

  private _collider: BoxCollider2D = null!;
  private _isGrounded: boolean = false;

  get isGrounded(): boolean {
    return this._isGrounded;
  }

  onLoad() {
    const collider = this.getComponent(BoxCollider2D);
    if (!collider) {
      warn("[GroundChecker] Missing BoxCollider2D on the same node.");
      return;
    }
    this._collider = collider;
  }

  refreshGroundedByRaycast() {
    if (!this._collider) {
      this._isGrounded = false;
      return;
    }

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
  }

  private hasRayHit(start: Vec2, end: Vec2): boolean {
    const results = PhysicsSystem2D.instance.raycast(
      start,
      end,
      ERaycast2DType.All,
      0xffffffff,
    );

    for (const result of results) {
      const collider = result.collider;
      if (!collider || collider.sensor) {
        continue;
      }

      if (this.shouldIgnoreAsGround(collider.node)) {
        continue;
      }

      return true;
    }

    return false;
  }

  private shouldIgnoreAsGround(node: Node | null): boolean {
    if (!node || !node.isValid) {
      return true;
    }

    for (const componentName of GroundChecker.NON_GROUND_COMPONENT_NAMES) {
      if (this.hasComponentInParentChain(node, componentName)) {
        return true;
      }
    }

    return false;
  }

  private hasComponentInParentChain(
    node: Node,
    componentName: string,
  ): boolean {
    let current: Node | null = node;
    while (current) {
      if (current.getComponent(componentName)) {
        return true;
      }
      current = current.parent;
    }

    return false;
  }
}
