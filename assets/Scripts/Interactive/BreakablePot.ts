import {
  _decorator,
  Component,
  Collider2D,
  Contact2DType,
  Prefab,
  instantiate,
  RigidBody2D,
  Vec2,
  Vec3,
  IPhysics2DContact,
} from "cc";
import { PlayerController } from "../Player/PlayerController";

const { ccclass, property } = _decorator;

@ccclass("BreakablePot")
export class BreakablePot extends Component {
  private static readonly STOMP_NORMAL_THRESHOLD = 0.3;
  private static readonly DROP_OFFSET_X = 180;
  private static readonly DROP_DELAY_SECONDS = 0.5;

  @property(Prefab)
  breakEffect: Prefab | null = null; // Break particle effect

  @property(Prefab)
  itemDrop: Prefab | null = null; // Dropped item prefab JumpBoostItem

  @property
  bounceForce: number = 10; // Upward bounce force after stomp

  private _isBroken: boolean = false;
  private _collider: Collider2D | null = null;

  onLoad(): void {
    this._collider = this.getComponent(Collider2D);
    if (this._collider) {
      this._collider.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
    }
  }

  onDestroy(): void {
    if (this._collider) {
      this._collider.off(
        Contact2DType.BEGIN_CONTACT,
        this.onBeginContact,
        this,
      );
    }
  }

  onBeginContact(
    selfCollider: Collider2D,
    otherCollider: Collider2D,
    contact: IPhysics2DContact | null,
  ): void {
    if (this._isBroken) return;

    const player = this.findPlayerController(otherCollider);
    if (!player || !contact) return;

    if (!this.isStompContact(selfCollider, contact)) {
      return;
    }

    this._isBroken = true;
    player.setJumpLockedByPot(true);
    this.breakPot();
    this.applyBounce(player);
    this.unlockJumpNextFrame(player);
  }

  breakPot(): void {
    // spawn break effect
    if (this.breakEffect) {
      const effect = instantiate(this.breakEffect);
      effect.setParent(this.node.parent);
      effect.setPosition(this.node.position);
    }

    // hide pot and disable collisions
    const collider = this.getComponent(Collider2D);
    if (collider) collider.enabled = false;
    this.node.setScale(new Vec3(0, 0, 1));
    const spawnWorldPos = this.node.worldPosition.clone(); // Cache world position

    // Drop item after delay, then destroy pot
    this.scheduleOnce(() => {
      if (this.itemDrop && this.node.parent) {
        const item = instantiate(this.itemDrop);

        // disable first to avoid wrong physics init position
        item.active = false;

        item.setParent(this.node.parent);

        // Place at break point with configured X offset
        item.setWorldPosition(
          spawnWorldPos.x - BreakablePot.DROP_OFFSET_X,
          spawnWorldPos.y,
          spawnWorldPos.z,
        );

        // re enable so physics starts at the new position
        item.active = true;
      }

      // Remove pot
      this.node.destroy();
    }, BreakablePot.DROP_DELAY_SECONDS);
  }

  private findPlayerController(collider: Collider2D): PlayerController | null {
    let player = collider.getComponent(PlayerController);
    if (player) {
      return player;
    }

    let current = collider.node.parent;
    while (current && !player) {
      player = current.getComponent(PlayerController);
      current = current.parent;
    }

    return player;
  }

  private isStompContact(
    selfCollider: Collider2D,
    contact: IPhysics2DContact,
  ): boolean {
    const normal = contact.getWorldManifold().normal;

    if (contact.colliderA === selfCollider) {
      // A is pot, B is player. Normal points pot to player (y > 0)
      return normal.y > BreakablePot.STOMP_NORMAL_THRESHOLD;
    }

    // normal points player to pot (y < 0)
    return normal.y < -BreakablePot.STOMP_NORMAL_THRESHOLD;
  }

  private applyBounce(player: PlayerController): void {
    const rb = player.getComponent(RigidBody2D);
    if (!rb) {
      return;
    }

    // Reset Y velocity to bounce up
    rb.linearVelocity = new Vec2(rb.linearVelocity.x, this.bounceForce);
  }

  private unlockJumpNextFrame(player: PlayerController): void {
    // Unlock jump after this frame break handling
    this.scheduleOnce(() => {
      if (player.node && player.node.isValid) {
        player.setJumpLockedByPot(false);
      }
    }, 0);
  }
}
