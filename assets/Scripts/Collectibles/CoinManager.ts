import { _decorator, Component, Label } from "cc";
const { ccclass, property } = _decorator;

@ccclass("CoinManager")
export class CoinManager extends Component {
  public static instance: CoinManager = null;

  @property({ type: Label, tooltip: "Kéo Label hiển thị số tiền vào đây" })
  coinLabel: Label = null;

  private _coinCount: number = 0;

  onLoad() {
    CoinManager.instance = this;
    this.updateUI();
  }

  addCoin(amount: number) {
    this._coinCount += amount;
    this.updateUI();
  }

  updateUI() {
    if (this.coinLabel) {
      this.coinLabel.string = this._coinCount.toString();
    }
  }
}
