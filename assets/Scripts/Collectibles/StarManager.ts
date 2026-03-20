import {
  _decorator,
  Component,
  Node,
  Sprite,
  SpriteFrame,
  Vec3,
  tween,
  UITransform,
  Canvas,
  find,
  director,
} from "cc";

const { ccclass, property } = _decorator;

@ccclass("StarManager")
export class StarManager extends Component {
  static instance: StarManager | null = null;

  @property([Node])
  stars: Node[] = [];

  @property(SpriteFrame)
  starFullSprite: SpriteFrame | null = null;

  @property(Node)
  flyingRoot: Node | null = null;

  @property
  flyDuration: number = 0.8;

  @property
  flyingScale: number = 1;

  @property
  holdAtCenterDuration: number = 0.12;

  @property
  centerPulseScale: number = 1.25;

  @property
  centerPulseDuration: number = 0.12;

  private _count = 0;

  onLoad() {
    StarManager.instance = this;
  }

  onDestroy() {
    if (StarManager.instance === this) {
      StarManager.instance = null;
    }
  }

  collect(worldPos: Vec3): void {
    if (!this.validateSetup()) {
      return;
    }

    if (this._count >= this.stars.length) {
      return;
    }

    const targetNode = this.stars[this._count];
    if (!targetNode || !targetNode.isValid) {
      return;
    }

    this._count += 1;
    this.flyAndFill(worldPos, targetNode);
  }

  private validateSetup(): boolean {
    if (!this.starFullSprite) {
      return false;
    }

    if (this.stars.length === 0) {
      return false;
    }

    return true;
  }

  private flyAndFill(_worldPos: Vec3, targetNode: Node): void {
    // 1. Find the UI Root (Canvas)
    // The most robust way is to walk up from the target UI node until we find the Canvas.
    let fxRoot: Node | null = this.flyingRoot;

    if (!fxRoot) {
      let current = targetNode.parent;
      while (current) {
        if (current.getComponent(Canvas)) {
          fxRoot = current;
          break;
        }
        current = current.parent;
      }
    }

    if (!fxRoot) {
      fxRoot = find("Canvas") || find("Canvas-UI");
    }

    if (!fxRoot) {
      fxRoot = targetNode.parent;
    }

    if (!fxRoot) {
      return;
    }

    const fxRootUI = fxRoot.getComponent(UITransform);
    if (!fxRootUI) {
      return;
    }

    const targetSprite = targetNode.getComponent(Sprite);
    if (!targetSprite) {
      return;
    }

    const targetUI = targetNode.getComponent(UITransform);
    if (!targetUI) {
      return;
    }

    const tempNode = new Node("FlyingStar");
    tempNode.layer = fxRoot.layer;

    const tempSprite = tempNode.addComponent(Sprite);
    tempSprite.spriteFrame = this.starFullSprite;
    tempSprite.trim = false;
    tempSprite.sizeMode = Sprite.SizeMode.CUSTOM;

    const tempUI =
      tempNode.getComponent(UITransform) ?? tempNode.addComponent(UITransform);
    tempUI.setContentSize(targetUI.contentSize);

    tempNode.setScale(this.flyingScale, this.flyingScale, 1);
    fxRoot.addChild(tempNode);
    tempNode.setSiblingIndex(fxRoot.children.length - 1);

    const startPos = new Vec3(0, 0, 0);
    tempNode.setPosition(startPos);

    const targetPos = fxRootUI.convertToNodeSpaceAR(targetNode.worldPosition);
    targetPos.z = 0;

    const pulseScale = this.flyingScale * this.centerPulseScale;

    tween(tempNode)
      .delay(this.holdAtCenterDuration)
      .to(
        this.centerPulseDuration,
        { scale: new Vec3(pulseScale, pulseScale, 1) },
        { easing: "sineOut" },
      )
      .to(
        this.centerPulseDuration,
        { scale: new Vec3(this.flyingScale, this.flyingScale, 1) },
        { easing: "sineIn" },
      )
      .to(this.flyDuration, { position: targetPos }, { easing: "quadInOut" })
      .call(() => {
        targetSprite.spriteFrame = this.starFullSprite;
        tempNode.destroy();
      })
      .start();
  }
}
