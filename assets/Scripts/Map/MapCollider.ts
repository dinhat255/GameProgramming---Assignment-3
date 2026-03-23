import {
  _decorator,
  Component,
  TiledMap,
  BoxCollider2D,
  RigidBody2D,
  ERigidBody2DType,
  Node,
  Size,
  PhysicsSystem2D,
  UITransform,
} from "cc";
import { Hazard } from "./Hazard";
import { Portal } from "./Portal";
const { ccclass, property } = _decorator;

@ccclass("MapCollider")
export class MapCollider extends Component {
  @property(TiledMap)
  tiledMap: TiledMap = null;

  @property
  offsetX: number = 106;

  @property
  offsetY: number = -173;

  start() {
    PhysicsSystem2D.instance.enable = true;
    // PhysicsSystem2D.instance.debugDrawFlags = 1;

    if (!this.tiledMap) {
      return;
    }

    const ui = this.tiledMap.node.getComponent(UITransform);
    if (!ui) {
      return;
    }

    // Process "Collisions" group (Solid Ground)
    this.processObjectGroup("Collisions", ui, "Solid");

    // Process "Hazards" group (Deadly zones)
    this.processObjectGroup("Hazards", ui, "Hazard");

    // Process "Portals" group (Level Exit)
    this.processObjectGroup("Portals", ui, "Portal");
  }

  processObjectGroup(
    groupName: string,
    ui: UITransform,
    type: "Solid" | "Hazard" | "Portal",
  ): void {
    const group = this.tiledMap.getObjectGroup(groupName);
    if (!group) {
      return;
    }

    const objects = group.getObjects();
    if (!objects || objects.length === 0) {
      return;
    }

    objects.forEach((obj, i) => {
      const nodeName = `${type}_${i}`;
      const node = new Node(nodeName);
      this.tiledMap.node.addChild(node);

      // Add RigidBody
      const rb = node.addComponent(RigidBody2D);
      rb.type = ERigidBody2DType.Static;

      // Add Collider
      const collider = node.addComponent(BoxCollider2D);
      collider.size = new Size(obj.width, obj.height);
      collider.apply();

      // Configure based on Type
      if (type === "Hazard") {
        collider.sensor = false; // Changed to false so Box can stand on it
        rb.enabledContactListener = true;
        node.addComponent(Hazard);
      } else if (type === "Portal") {
        collider.sensor = true;
        rb.enabledContactListener = true;
        const portal = node.addComponent(Portal);
        // You can read custom properties from Tiled object here (e.g. "nextScene")
        // preventing complexity for now.
      }

      // Convert TMX object coordinates to cocos coordinates.
      const x = obj.x + obj.width / 2 - ui.width / 2 + this.offsetX;
      const y = obj.y + obj.height / 2 - ui.height / 2 + this.offsetY;
      node.setPosition(x, y);
    });
  }
}
