import {
  _decorator,
  Component,
  Collider2D,
  Contact2DType,
  Node,
  PhysicsSystem2D,
  RigidBody2D,
  Vec3,
  AudioClip,
} from "cc";
import { PlayerController } from "../Player/PlayerController";
import { AudioManager } from "../Audio/AudioManager";

const { ccclass, property } = _decorator;

type StarManagerLike = Component & {
  collect(worldPos: Vec3): void;
};

@ccclass("StarCollectible")
export class StarCollectible extends Component {
  @property(Node)
  managerNode: Node | null = null;

  @property({ type: AudioClip, tooltip: "Kéo âm thanh Star vào đây" })
  collectSound: AudioClip = null;

  private _collected = false;

  onLoad() {
    PhysicsSystem2D.instance.enable = true;

    // Use find("Path/To/Node") if node is not direct child of scene.
    // Or just "Canvas-UI/StarManager" if it's there.
    if (!this.managerNode) {
      // Try to find StarManager in scene root or canvas
      const canvas = this.node.scene.getChildByName("Canvas");
      if (canvas) {
        // Look for manager component logic here if needed
      }
    }

    const col = this.getComponent(Collider2D);
    if (col) {
      // Ensure it's a sensor so player passes through instead of blocked
      col.sensor = true;
      col.on(Contact2DType.BEGIN_CONTACT, this.onContact, this);
    }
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

    if (!this.collectSound) {
      console.warn("StarCollectible: Chưa gắn collectSound vào Script!");
    }

    if (!AudioManager.instance) {
      console.warn("StarCollectible: Chưa có AudioManager trong Scene!");
    } else if (this.collectSound) {
      AudioManager.instance.playEffect(this.collectSound);
    }

    if (manager) {
      manager.collect(this.node.worldPosition.clone());
    }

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
