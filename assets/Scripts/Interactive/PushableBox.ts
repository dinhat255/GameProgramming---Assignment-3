import {
  _decorator,
  Component,
  RigidBody2D,
  Collider2D,
  Contact2DType,
  Vec2,
  Vec3,
} from "cc";
import { WalkingEnemy } from "../Enemies/WalkingEnemy";

const { ccclass, property } = _decorator;

@ccclass("PushableBox")
export class PushableBox extends Component {
  @property({
    tooltip: "Vận tốc rơi Y tối thiểu để giết địch (số âm, ví dụ -8)",
  })
  minVerticalVelocityToKill: number = -2;

  private _collider: Collider2D | null = null;
  private _rb: RigidBody2D | null = null;

  onLoad() {
    this._rb = this.getComponent(RigidBody2D);
    this._collider = this.getComponent(Collider2D);

    if (this._rb) {
      this._rb.fixedRotation = false; // Cho phép xoay tự do
      this._rb.linearDamping = 5;
      this._rb.gravityScale = 20;
      this._rb.enabledContactListener = true;
    }

    if (this._collider) {
      this._collider.density = 5;
      this._collider.friction = 0.5;
      this._collider.on(Contact2DType.BEGIN_CONTACT, this.onContact, this);
    }
  }

  getEnemy(collider: Collider2D): WalkingEnemy | null {
    if (!collider || !collider.node || !collider.node.isValid) return null;
    let enemy = collider.getComponent(WalkingEnemy);
    if (!enemy) {
      enemy = collider.node.parent?.getComponent(WalkingEnemy);
    }
    return enemy;
  }

  onContact(selfCollider: Collider2D, otherCollider: Collider2D, contact: any) {
    if (!this._rb) return;
    const enemy = this.getEnemy(otherCollider);
    if (enemy) {
      const velocity = this._rb.linearVelocity;
      const boxPos = this.node.worldPosition;
      const enemyPos = enemy.node.worldPosition;
      const isFallingFast = velocity.y < this.minVerticalVelocityToKill;
      const isAboveEnemy = boxPos.y > enemyPos.y + 10;
      if (isFallingFast && isAboveEnemy) {
        if (enemy.node && enemy.node.isValid) {
          // Thay vì destroy ngay, gọi hàm die() bên Enemy để chạy animation
          // enemy.node.destroy();
          if (typeof enemy.die === "function") {
            enemy.die();
          } else {
            enemy.node.destroy();
          }
        }
        this._rb.linearVelocity = new Vec2(velocity.x, 6);
      }
    }
  }
}
