import {
  _decorator,
  Component,
  Node,
  Button,
  Vec3,
  tween,
  UITransform,
  find,
  SpriteFrame,
  Sprite,
  Canvas,
} from "cc";
import { PlayerController } from "../Player/PlayerController";

const { ccclass, property } = _decorator;

@ccclass("JumpBoostManager")
export class JumpBoostManager extends Component {
  public static instance: JumpBoostManager | null = null;

  @property(Node)
  boostButton: Node | null = null;

  @property(SpriteFrame)
  flyingIconSprite: SpriteFrame | null = null; // SpriteFrame to fly

  @property(Node)
  flyingRoot: Node | null = null; // Optional root to spawn flying icon

  onLoad() {
    JumpBoostManager.instance = this;

    if (this.boostButton) {
      this.boostButton.active = false;
    }
  }

  start() {
    // Add click listener separately to ensure it is registered on Start
    if (this.boostButton) {
      this.boostButton.on(
        Button.EventType.CLICK,
        this.onBoostButtonClicked,
        this,
      );
    }
  }

  onDestroy() {
    if (this.boostButton) {
      this.boostButton.off(
        Button.EventType.CLICK,
        this.onBoostButtonClicked,
        this,
      );
    }
  }

  public collectItem(worldPos: Vec3) {
    // worldPos param kept for interface consistency, though unused for UI-center spawn
    if (!this.flyingIconSprite || !this.boostButton) {
      console.warn(
        "JumpBoostManager: Missing references (SpriteFrame or Button)!",
      );
      if (this.boostButton) this.showButton(); // Fallback
      return;
    }

    // 1. Find UI Root (Canvas/Parent)
    let fxRoot: Node | null = this.flyingRoot;
    if (!fxRoot) {
      // Try to find Canvas from button
      let current = this.boostButton.parent;
      while (current) {
        if (current.getComponent(Canvas)) {
          fxRoot = current;
          break;
        }
        current = current.parent;
      }
    }

    if (!fxRoot) {
      // Fallback searching by name
      fxRoot = find("Canvas-UI") || find("Canvas");
    }

    if (!fxRoot) {
      console.warn("JumpBoostManager: Could not find UI Root!");
      this.showButton();
      return;
    }

    const fxRootUI = fxRoot.getComponent(UITransform);
    if (!fxRootUI) return;

    // 2. Create Flying Node
    const flyingNode = new Node("FlyingJumpBoost");
    flyingNode.layer = fxRoot.layer;

    const sprite = flyingNode.addComponent(Sprite);
    sprite.spriteFrame = this.flyingIconSprite;
    sprite.sizeMode = Sprite.SizeMode.TRIMMED; // Or CUSTOM if you set size

    // Add UITransform if not added by default
    let flyUI = flyingNode.getComponent(UITransform);
    if (!flyUI) flyUI = flyingNode.addComponent(UITransform);

    // Optional: match button size or set fixed size
    // flyUI.setContentSize(100, 100);

    flyingNode.setScale(1.5, 1.5, 1);
    fxRoot.addChild(flyingNode);

    // 3. Set Start Position (Center of Screen/Root)
    flyingNode.setPosition(0, 0, 0);

    // 4. Calculate Target Position (Button)
    // Convert button world pos to fxRoot local pos
    const btnWorldPos = this.boostButton
      .getComponent(UITransform)
      ?.convertToWorldSpaceAR(new Vec3(0, 0, 0));
    let targetPos = new Vec3();
    if (btnWorldPos) {
      targetPos = fxRootUI.convertToNodeSpaceAR(btnWorldPos);
    } else {
      targetPos = this.boostButton.position.clone(); // Fallback
    }

    // 5. Animate
    tween(flyingNode)
      .to(0.3, { scale: new Vec3(1.2, 1.2, 1) }, { easing: "sineOut" }) // Pulse at center
      .to(
        0.6,
        { position: targetPos, scale: new Vec3(0.5, 0.5, 1) },
        { easing: "cubicIn" },
      ) // Fly to button
      .call(() => {
        flyingNode.destroy(); // Cleanup temp node
        this.showButton();
      })
      .start();
  }

  private showButton() {
    if (this.boostButton) {
      this.boostButton.active = true;
      this.boostButton.setScale(0, 0, 1);

      // Allow interaction
      const btn = this.boostButton.getComponent(Button);
      if (btn) btn.interactable = true;

      // Pop in animation for button
      tween(this.boostButton)
        .to(0.3, { scale: new Vec3(1, 1, 1) }, { easing: "backOut" })
        .start();
    }
  }

  private onBoostButtonClicked() {
    if (PlayerController.instance) {
      PlayerController.instance.hasJumpBoost = true;

      // Visual feedback: Button pressed -> Waiting for jump
      // Disable interaction so they don't click again
      const btn = this.boostButton?.getComponent(Button);
      if (btn) btn.interactable = false;

      // Maybe change opacity or color here if desired
    }
  }

  public onJumpBoostUsed() {
    // Player jumped, hide button
    if (this.boostButton && this.boostButton.active) {
      tween(this.boostButton)
        .to(0.2, { scale: new Vec3(0, 0, 1) })
        .call(() => {
          this.boostButton!.active = false;
          const btn = this.boostButton!.getComponent(Button);
          if (btn) btn.interactable = true; // Reset for next time
        })
        .start();
    }
  }
}
