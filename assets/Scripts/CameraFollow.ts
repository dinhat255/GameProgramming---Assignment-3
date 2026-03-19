import { _decorator, Component, Node, Rect, UITransform, Vec3, view } from "cc";
const { ccclass, property } = _decorator;

@ccclass("CameraFollow")
export class CameraFollow extends Component {
  @property(Node)
  target: Node | null = null;

  @property
  followSpeed: number = 8;

  @property
  followX: boolean = true;

  @property
  followY: boolean = false;

  @property(Vec3)
  offset: Vec3 = new Vec3(0, 0, 0);

  @property
  useBounds: boolean = true;

  @property
  clampX: boolean = true;

  @property
  clampY: boolean = false;

  @property(Node)
  boundsRoot: Node | null = null;

  @property
  includeChildrenInBounds: boolean = true;

  @property(Node)
  viewportRoot: Node | null = null;

  @property
  keepInitialZ: boolean = true;

  @property
  pixelSnap: boolean = true;

  private _desiredWorldPos: Vec3 = new Vec3();
  private _currentWorldPos: Vec3 = new Vec3();
  private _initialCameraZ: number = 0;
  private _initialCameraY: number = 0;

  onEnable() {
    this.node.getWorldPosition(this._currentWorldPos);
    this._initialCameraZ = this._currentWorldPos.z;
    this._initialCameraY = this._currentWorldPos.y;
    this.snapToTarget();
  }

  start() {
    this.node.getWorldPosition(this._currentWorldPos);
    this._initialCameraZ = this._currentWorldPos.z;
    this._initialCameraY = this._currentWorldPos.y;
    this.snapToTarget();
  }

  lateUpdate(dt: number) {
    if (!this.target) return;

    this.target.getWorldPosition(this._desiredWorldPos);
    Vec3.add(this._desiredWorldPos, this._desiredWorldPos, this.offset);
    if (!this.followX) {
      this._desiredWorldPos.x = this._currentWorldPos.x;
    }
    if (!this.followY) {
      this._desiredWorldPos.y = this._initialCameraY;
    }
    if (this.keepInitialZ) {
      this._desiredWorldPos.z = this._initialCameraZ;
    }

    if (this.useBounds) {
      this.clampToBounds(this._desiredWorldPos);
    }

    this.node.getWorldPosition(this._currentWorldPos);
    const t = Math.min(1, this.followSpeed * dt);
    Vec3.lerp(
      this._currentWorldPos,
      this._currentWorldPos,
      this._desiredWorldPos,
      t,
    );

    if (this.pixelSnap) {
      this._currentWorldPos.x = Math.round(this._currentWorldPos.x);
      this._currentWorldPos.y = Math.round(this._currentWorldPos.y);
    }

    this.node.setWorldPosition(this._currentWorldPos);
  }

  private snapToTarget() {
    if (!this.target) return;

    this.target.getWorldPosition(this._desiredWorldPos);
    Vec3.add(this._desiredWorldPos, this._desiredWorldPos, this.offset);
    if (!this.followX) {
      this._desiredWorldPos.x = this._currentWorldPos.x;
    }
    if (!this.followY) {
      this._desiredWorldPos.y = this._initialCameraY;
    }
    if (this.keepInitialZ) {
      this._desiredWorldPos.z = this._initialCameraZ;
    }

    if (this.pixelSnap) {
      this._desiredWorldPos.x = Math.round(this._desiredWorldPos.x);
      this._desiredWorldPos.y = Math.round(this._desiredWorldPos.y);
    }

    if (this.useBounds) {
      this.clampToBounds(this._desiredWorldPos);
    }

    this.node.setWorldPosition(this._desiredWorldPos);
  }

  private clampToBounds(pos: Vec3) {
    if (!this.boundsRoot) return;

    const bounds = this.getMergedWorldBounds(
      this.boundsRoot,
      this.includeChildrenInBounds,
    );
    if (!bounds) return;

    const viewportSize = this.getViewportSize();
    const halfViewW = viewportSize.x * 0.5;
    const halfViewH = viewportSize.y * 0.5;

    const centerX = bounds.x + bounds.width * 0.5;
    const centerY = bounds.y + bounds.height * 0.5;

    const minX = bounds.x + halfViewW;
    const maxX = bounds.x + bounds.width - halfViewW;
    const minY = bounds.y + halfViewH;
    const maxY = bounds.y + bounds.height - halfViewH;

    if (this.clampX) {
      pos.x = minX > maxX ? centerX : this.clamp(pos.x, minX, maxX);
    }
    if (this.clampY) {
      pos.y = minY > maxY ? centerY : this.clamp(pos.y, minY, maxY);
    }
  }

  private getMergedWorldBounds(
    root: Node,
    includeChildren: boolean,
  ): Rect | null {
    let merged: Rect | null = null;

    const mergeRect = (rect: Rect) => {
      if (!merged) {
        merged = new Rect(rect.x, rect.y, rect.width, rect.height);
        return;
      }

      const minX = Math.min(merged.x, rect.x);
      const minY = Math.min(merged.y, rect.y);
      const maxX = Math.max(merged.x + merged.width, rect.x + rect.width);
      const maxY = Math.max(merged.y + merged.height, rect.y + rect.height);
      merged.set(minX, minY, maxX - minX, maxY - minY);
    };

    const visit = (node: Node) => {
      const ui = node.getComponent(UITransform);
      if (ui) {
        mergeRect(ui.getBoundingBoxToWorld());
      }

      if (!includeChildren) return;
      for (const child of node.children) {
        visit(child);
      }
    };

    visit(root);
    return merged;
  }

  private getViewportSize(): Vec3 {
    const viewportUi = this.viewportRoot?.getComponent(UITransform);
    if (viewportUi) {
      return new Vec3(viewportUi.width, viewportUi.height, 0);
    }

    const size = view.getVisibleSize();
    return new Vec3(size.width, size.height, 0);
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }
}
