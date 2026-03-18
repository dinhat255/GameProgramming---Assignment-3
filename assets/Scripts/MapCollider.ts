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

    const group = this.tiledMap.getObjectGroup("Collisions");
    if (!group) {
      return;
    }

    const objects = group.getObjects();
    if (!objects || objects.length === 0) {
      return;
    }

    const ui = this.tiledMap.node.getComponent(UITransform);
    if (!ui) {
      return;
    }

    objects.forEach((obj, i) => {
      const node = new Node("Collider_" + i);
      this.tiledMap.node.addChild(node);

      const rb = node.addComponent(RigidBody2D);
      rb.type = ERigidBody2DType.Static;

      const collider = node.addComponent(BoxCollider2D);
      collider.size = new Size(obj.width, obj.height);

      // Convert TMX object coordinates to cocos coordinates.
      const x = obj.x + obj.width / 2 - ui.width / 2 + this.offsetX;
      const y = obj.y + obj.height / 2 - ui.height / 2 + this.offsetY;

      node.setPosition(x, y);
      collider.apply();
    });
  }
}
