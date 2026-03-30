import {
  _decorator,
  Component,
  RigidBody2D,
  Collider2D,
  Contact2DType,
  IPhysics2DContact,
  Vec2,
} from "cc";
import { WalkingEnemy } from "../Enemies/WalkingEnemy";

const { ccclass, property } = _decorator;

@ccclass("PushableBox")
export class PushableBox extends Component {
  private static readonly ENEMY_Y_OFFSET = 10;
  private static readonly BOUNCE_UP_VELOCITY = 6;

  @property
  minVerticalVelocityToKill: number = -2;

  private _collider: Collider2D | null = null;
  private _rb: RigidBody2D | null = null;

  onLoad(): void {
    this._rb = this.getComponent(RigidBody2D);
    this._collider = this.getComponent(Collider2D);

    if (this._rb) {
      // Keep the same physics behavior as before
      this._rb.fixedRotation = false;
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

  onDestroy(): void {
    if (this._collider) {
      this._collider.off(Contact2DType.BEGIN_CONTACT, this.onContact, this);
    }
  }

  private findEnemy(collider: Collider2D): WalkingEnemy | null {
    if (!collider || !collider.node || !collider.node.isValid) return null;

    let enemy = collider.getComponent(WalkingEnemy);
    if (!enemy) {
      enemy = collider.node.parent?.getComponent(WalkingEnemy);
    }

    return enemy;
  }

  private onContact(
    _selfCollider: Collider2D,
    otherCollider: Collider2D,
    _contact: IPhysics2DContact | null,
  ): void {
    if (!this._rb) return;

    const enemy = this.findEnemy(otherCollider);
    if (!enemy) {
      return;
    }

    const velocity = this._rb.linearVelocity;
    const boxPos = this.node.worldPosition;
    const enemyPos = enemy.node.worldPosition;
    const isFallingFast = velocity.y < this.minVerticalVelocityToKill;
    const isAboveEnemy = boxPos.y > enemyPos.y + PushableBox.ENEMY_Y_OFFSET;

    if (!isFallingFast || !isAboveEnemy) {
      return;
    }

    this.killEnemy(enemy);
    this._rb.linearVelocity = new Vec2(
      velocity.x,
      PushableBox.BOUNCE_UP_VELOCITY,
    );
  }

  private killEnemy(enemy: WalkingEnemy): void {
    if (!enemy.node || !enemy.node.isValid) {
      return;
    }

    // Use enemy.die first so enemy handles its own death flow
    if (typeof enemy.die === "function") {
      enemy.die();
      return;
    }

    enemy.node.destroy();
  }
}
