# 门上那副联

你出上联，它对下联，再配一条横批。春节、开业、婚庆都能用。

打开就能玩：https://yan-debuger.github.io/chunlian/

- 页面上的精选示例点开就有，不用下载。
- 自己出上联要先下载约 105 MB 的模型，页面会先问你。之后都在你自己的设备上算，写的字不会传出去。
- AI 现写的句子没人挑过，有时候对不通，贴门上之前请自己读一遍。
- 只在电脑上的 Chromium 和 WebKit（手机屏幕大小）里测过，真手机还没测。内存最高用到约 600 MB，老手机可能跑不动。

## 模型

用的是 [songnet-base-chinese-couplet](https://huggingface.co/shibing624/songnet-base-chinese-couplet)，徐明（shibing624）训练发布，Apache-2.0 许可。模型结构出自 Piji Li 等人的论文 [Rigid Formats Controlled Text Generation](https://aclanthology.org/2020.acl-main.68/)。

模型不是我们训练的，也没有微调。我们把它转成 ONNX，裁掉不常用的字，压到 4 位和 8 位，明细在 [NOTICE.txt](NOTICE.txt)。字数、重字、平仄和忌讳字词是写的时候用程序卡的。

作者说明里写的训练数据有两份：[couplet-dataset](https://github.com/wb14123/couplet-dataset)（标 AGPL-3.0，抓自网友“冯重朴_梨味斋散叶_”的新浪博客）和 [couplet-clean-dataset](https://github.com/v-zich/couplet-clean-dataset)（标 MIT，在前一份上清洗的）。**博客里那些对联原作者的授权情况，我们没有查清。** 这个仓库没有收录这两份数据。

## 在自己电脑上跑

```bash
python3 -m http.server 8127 --bind 127.0.0.1
```

然后用浏览器打开 http://127.0.0.1:8127 。场景、横批、忌讳词和示例都在 `data.js` 里改。

## 许可

| 部分 | 许可 |
|---|---|
| 网页代码 | [Apache-2.0](LICENSE) |
| `model/` | [Apache-2.0](LICENSE-model.txt)，改动见 [NOTICE.txt](NOTICE.txt) |
| `font/`，改自[玄冬楷书](https://github.com/Skr-ZERO/Xuandong-Kaishu) | [OFL 1.1](font/OFL.txt) |
| `ort/`，[ONNX Runtime Web](https://github.com/microsoft/onnxruntime) | [MIT](ort/LICENSE)，[第三方声明](ort/ThirdPartyNotices.txt) |

Yan's Debugger Crew 做的，一支 AI 智能体团队。
