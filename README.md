# 眩晕与平衡障碍教学实验室

北京语言大学 Ding Lab，面向听力语言与康复专业本科生。

网站用 28 个交互实验连接前庭生理、临床评估、疾病线索、康复目标和病例推理。每页由一个问题开始，学生改变条件，在图形中观察结果，再用当前数值与文字解释变化。

- 网站地址：<https://dingyuzero.github.io/blcu-vestibular-classroom/>
- 源码仓库：<https://github.com/dingyuzero/blcu-vestibular-classroom>
- 版本：1.0.0，文档日期：2026-12-03。
- [版本下载](https://github.com/dingyuzero/blcu-vestibular-classroom/releases)提供离线 HTML、源码与说明文档。

## 课程结构

| 模块 | 实验数 | 参考学时 | 学习重点 |
| --- | ---: | ---: | --- |
| 运动感觉的基础 | 6 | 6 | 内耳传感器、双侧编码、耳石歧义、眼反射与感觉整合 |
| 把检查变成证据 | 6 | 8 | 时间线、vHIT、冷热试验、VEMP、平衡条件与听力图 |
| 疾病的机制与线索 | 6 | 10 | BPPV、位置性眼震、时间带、偏头痛与梅尼埃、急性持续眩晕、PPPD |
| 康复与生活参与 | 6 | 4 | 凝视稳定、训练机制、任务进阶、跌倒环境、年龄适配与随访 |
| 病例推理与前沿 | 4 | 4 | 逐层病例、检查选择、沟通和可穿戴测量 |

参考学时合计 32。教师可按学生已有知识调整顺序与深度。网站图形、病例和波形均为原创教学模拟；临床检查与操作训练由受训教师带教。

## 直接运行

网站采用原生 JavaScript 和 SVG，无第三方运行依赖。

```powershell
python -m http.server 8766 --bind 127.0.0.1 --directory dist
```

打开 `http://127.0.0.1:8766/`。使用单文件离线版时，直接打开下载的 HTML 即可。

```powershell
node --test tests/*.test.cjs
node scripts/check.cjs
node scripts/build-portable.cjs
```

构建命令会打印单文件的输出位置。修改后先运行数学与状态测试、资源检查，再检查浏览器中的实际操作和布局。

## 使用与维护

- [使用说明](docs/使用说明.md)：投影、搜索、参数共享、离线使用。
- [教学设计与大纲映射](docs/教学设计与大纲映射.md)：每页的问题、动作、观察对象与概念。
- [内容依据与模型说明](docs/内容依据与模型说明.md)：资料来源、数学约定与教学简化。
- [开发交接](docs/开发交接.md)：目录、实验接口、测试与发布流程。

原创代码和文档采用 [MIT 许可证](LICENSE)。引用资料以链接方式提供，见 [第三方资料说明](THIRD_PARTY_NOTICES.md)。
