import {
  _decorator,
  Component,
  Collider2D,
  Contact2DType,
  PhysicsSystem2D,
  director,
  Graphics,
  Color,
  BoxCollider2D,
  find,
  Node,
  Button,
} from "cc";
import { PlayerController } from "../Player/PlayerController";

const { ccclass, property } = _decorator;

@ccclass("Portal")
export class Portal extends Component {
  @property
  nextSceneName: string = "Level2Scene"; // Default next level name

  @property(Graphics)
  private _graphics: Graphics | null = null;
  private _openDoorButton: Node | null = null;
  private _isPlayerInside: boolean = false;

  onLoad() {
    PhysicsSystem2D.instance.enable = true;

    const col = this.getComponent(Collider2D);
    if (col) {
      col.sensor = true; // Ensure it's a trigger
      col.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
      col.on(Contact2DType.END_CONTACT, this.onEndContact, this);
    }

    // Initialize Graphics for the white outline (create if not added)
    this._graphics = this.node.addComponent(Graphics);
    this._graphics.lineWidth = 10;
    this._graphics.strokeColor = Color.WHITE;
    this._graphics.fillColor = Color.TRANSPARENT;

    // Find the UI Button
    // Priority: Canvas-UI -> Canvas -> Canvas/UI
    let buttonNode = find("Canvas-UI/OpenDoorButton");

    if (!buttonNode) {
      buttonNode = find("Canvas/OpenDoorButton");
    }

    if (!buttonNode) {
      buttonNode = find("Canvas/UI/OpenDoorButton");
    }

    this._openDoorButton = buttonNode;

    // Hide button initially
    if (this._openDoorButton) {
      this._openDoorButton.active = false;
    } else {
      console.warn(
        "Portal: Could not find 'OpenDoorButton' in Canvas-UI, Canvas, or Canvas/UI.",
      );
    }
  }

  onBeginContact(selfCollider: Collider2D, otherCollider: Collider2D) {
    const player = otherCollider.getComponent(PlayerController);
    if (player) {
      this._isPlayerInside = true;
      this.showVisualFeedback(selfCollider);
      this.showButton();
    }
  }

  onEndContact(selfCollider: Collider2D, otherCollider: Collider2D) {
    const player = otherCollider.getComponent(PlayerController);
    if (player) {
      this._isPlayerInside = false;
      this.hideVisualFeedback();
      this.hideButton();
    }
  }

  showVisualFeedback(collider: Collider2D) {
    if (this._graphics && collider instanceof BoxCollider2D) {
      this._graphics.clear();
      const width = collider.size.width;
      const height = collider.size.height;
      // Draw centered rectangle outline
      // BoxCollider2D offset is usually (0,0) relative to node if centered.
      // If offset exists, we should add it? Tiled usually centers it.
      // Let's assume (0,0) offset for simplicity as MapCollider sets it up.
      this._graphics.rect(-width / 2, -height / 2, width, height);
      this._graphics.stroke();
    }
  }

  hideVisualFeedback() {
    if (this._graphics) {
      this._graphics.clear();
    }
  }

  showButton() {
    if (this._openDoorButton) {
      this._openDoorButton.active = true;
      const btn = this._openDoorButton.getComponent(Button);
      if (btn) {
        // Remove previous listeners to avoid stacking
        btn.node.off(Button.EventType.CLICK, this.onOpenDoorClicked, this);
        btn.node.on(Button.EventType.CLICK, this.onOpenDoorClicked, this);
      }
    }
  }

  hideButton() {
    if (this._openDoorButton) {
      this._openDoorButton.active = false;
      const btn = this._openDoorButton.getComponent(Button);
      if (btn) {
        btn.node.off(Button.EventType.CLICK, this.onOpenDoorClicked, this);
      }
    }
  }

  onOpenDoorClicked() {
    // Only proceed if player is still inside
    if (this._isPlayerInside) {
      this.finishLevel();
    }
  }

  finishLevel() {
    console.log("Level Complete! Loading next scene: " + this.nextSceneName);

    // Actually load the scene
    director.loadScene(this.nextSceneName);
  }
}
