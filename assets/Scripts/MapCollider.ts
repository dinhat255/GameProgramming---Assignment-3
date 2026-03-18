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

  start() {
    PhysicsSystem2D.instance.enable = true;
    // PhysicsSystem2D.instance.debugDrawFlags = 1;

    const group = this.tiledMap.getObjectGroup("Collisions");
    const objects = group.getObjects();

    const ui = this.tiledMap.node.getComponent(UITransform);

    objects.forEach((obj, i) => {
      const node = new Node("Collider_" + i);
      this.tiledMap.node.addChild(node);

      const rb = node.addComponent(RigidBody2D);
      rb.type = ERigidBody2DType.Static;

      const collider = node.addComponent(BoxCollider2D);
      collider.size = new Size(obj.width, obj.height);

      const x = obj.x + obj.width / 2 - ui.width / 2 + 106;
      const y = obj.y + obj.height / 2 - ui.height / 2 - 173;

      node.setPosition(x, y);

      //   console.log("POS:", x, y);
    });
  }
}
