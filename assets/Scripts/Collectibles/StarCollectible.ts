import {
  _decorator,
  Component,
  Collider2D,
  Contact2DType,
  Node,
  PhysicsSystem2D,
  RigidBody2D,
  Vec3,
} from "cc";
import { PlayerController } from "../Player/PlayerController";

const { ccclass, property } = _decorator;

type StarManagerLike = Component & {
  collect(worldPos: Vec3): void;
};

@ccclass("StarCollectible")
export class StarCollectible extends Component {
  @property(Node)
  managerNode: Node | null = null;

  private _collected = false;

  onLoad() {
    PhysicsSystem2D.instance.enable = true;

    this.enableContactListenerFor(this.node);
    const playerNode = this.findNodeByName(this.node.scene, "Player");
    if (playerNode) {
      this.enableContactListenerFor(playerNode);
    }

    const col = this.getComponent(Collider2D);
    if (!col) {
      return;
    }

    col.on(Contact2DType.BEGIN_CONTACT, this.onContact, this);
  }

  onDestroy() {
    const col = this.getComponent(Collider2D);
    col?.off(Contact2DType.BEGIN_CONTACT, this.onContact, this);
  }

  private onContact(_self: Collider2D, other: Collider2D): void {
    if (this._collected) {
      return;
    }

    const isPlayer = this.hasPlayerControllerInHierarchy(other.node);
    if (!isPlayer) {
      return;
    }

    const manager = this.getManager();
    if (!manager) {
      return;
    }

    this._collected = true;

    manager.collect(this.node.worldPosition.clone());
    this.node.destroy();
  }

  private getManager(): StarManagerLike | null {
    const direct = this.managerNode?.getComponent(
      "StarManager",
    ) as StarManagerLike | null;
    if (direct) {
      return direct;
    }

    const hudNode = this.node.scene
      .getChildByName("Canvas-UI")
      ?.getChildByName("StarHUD");

    return (
      (hudNode?.getComponent("StarManager") as StarManagerLike | null) ?? null
    );
  }

  private hasPlayerControllerInHierarchy(node: Node | null): boolean {
    let current: Node | null = node;
    while (current) {
      if (current.getComponent(PlayerController)) {
        return true;
      }

      current = current.parent;
    }

    return false;
  }

  private enableContactListenerFor(node: Node): void {
    const rb = node.getComponent(RigidBody2D);
    if (!rb) {
      return;
    }

    rb.enabledContactListener = true;
  }

  private findNodeByName(root: Node, name: string): Node | null {
    if (root.name === name) {
      return root;
    }

    for (const child of root.children) {
      const found = this.findNodeByName(child, name);
      if (found) {
        return found;
      }
    }

    return null;
  }
}
