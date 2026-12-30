# 全球经济发展名录 · Global Economic Atlas

一个中文交互式经济地图。你可以从世界地图进入国家档案，查看一国十年的经济变化，也可以把三个国家放在一起，比较同一年的人均 GDP、产业结构和对外贸易。

[打开世界地图](https://global-economic-atlas.netlify.app/) · [国家汇总与下载](https://global-economic-atlas.netlify.app/countries.html) · [国家对比](https://global-economic-atlas.netlify.app/compare.html) · [数据来源与范围](https://global-economic-atlas.netlify.app/about.html#sources)

[![世界经济地图预览，按 2025 年 GDP 总量着色，右侧为国家排名](docs/world-map.png)](https://global-economic-atlas.netlify.app/)

## 从一个问题开始

| 想了解什么 | 可以这样查 |
| --- | --- |
| 中国、美国和德国的制造业占比有多大？ | 打开[三国对比](https://global-economic-atlas.netlify.app/compare.html?a=CHN&b=USA&c=DEU)，在「产业增加值」中查看制造业一行。切换年份可回看历史数据。 |
| 日本过去十年的物价如何变化？ | 进入[日本档案](https://global-economic-atlas.netlify.app/asia/jpn.html)，在「经济概况」的走势图中选择「居民消费价格涨幅」。点击年份可查看当年的其他指标。 |
| 怎样下载亚洲国家的经济数据？ | 在[国家汇总](https://global-economic-atlas.netlify.app/countries.html)选择「亚洲」，点击下载 CSV。导出文件包含筛选国家的全部年份和全部指标。 |
| 如何从全国行业数据查到地方企业？ | 沿[中国](https://global-economic-atlas.netlify.app/asia/chn.html) → [广东省](https://global-economic-atlas.netlify.app/asia/cn-gd.html) → [深圳市](https://global-economic-atlas.netlify.app/asia/cn-gd-sz.html)浏览研究样本，或直接查阅[产业名录](https://global-economic-atlas.netlify.app/industries.html)和[重点企业](https://global-economic-atlas.netlify.app/companies.html)。 |

## 数据覆盖

名录为 **195 个国家**建立了入口，包含联合国 193 个会员国和 2 个观察员国。当前宏观数据覆盖 **2016–2025 年，共 20 项指标**。产业与企业档案仍在逐步编写，目前的研究样本集中在中国、广东和深圳，资料年份在各档案中单独标注。

| 类别 | 指标 |
| --- | --- |
| 经济规模 | GDP、实际 GDP 增速、人均 GDP、按购买力平价计算的人均 GDP |
| 物价与就业 | 居民消费价格涨幅、失业率（国际劳工组织模型估计） |
| 人口与发展 | 总人口、人口增速、城镇人口占比、出生时预期寿命 |
| 产业增加值 | 农林牧渔业、工业（含建筑业）、制造业、服务业增加值占 GDP 的比重 |
| 贸易与投资 | 货物和服务出口额、进口额，以及进出口总额、资本形成总额、外商直接投资净流入、经常账户余额各自占 GDP 的比重 |

### 如何读数

- **年份**　默认展示已收录的最新年份，当前为 2025 年。分享时可用链接固定年份，例如[查看 2020 年世界地图](https://global-economic-atlas.netlify.app/?year=2020)。
- **缺失值**　2025 年有 185 个国家提供 GDP 数据、194 个国家提供人口数据。该年度的预期寿命暂缺，可切换到 2024 年查看。页面用「—」表示缺数，CSV 留空，不用其他年份的数据补齐。
- **比较口径**　GDP 和进出口额按现价美元计，实际 GDP 增速按不变价计算，购买力平价指标按现价国际元计。制造业已包含在工业中，不能重复加总。
- **下载格式**　CSV 每行对应一个国家和一个年份，以三字码和年度联合标识。数值保留原始单位，例如 GDP 以美元记录，百分比列中的 5 表示 5%。另附待核实指标、来源和数据版本。

宏观数据取自[世界银行世界发展指标（WDI）](https://databank.worldbank.org/source/world-development-indicators)，当前快照的接口版本日期为 2026-12-16。国家页可展开「指标来源」核对各项数据。地图边界与地名主要来自 Natural Earth、DataV 和 GeoNames，部分地区沿用较早的区划，城市点位仅用于定位。详细出处与使用条款见[关于名录](https://global-economic-atlas.netlify.app/about.html#sources)。

## 本地使用

下载或克隆仓库后，直接用浏览器打开根目录的 [index.html](index.html) 即可离线浏览。地图和数据随仓库提供，访问外部来源时需要联网。

项目使用 HTML、CSS 和原生 JavaScript。生成发布版需要 Node.js 24，在仓库根目录运行以下命令，无需安装 npm 依赖。

```sh
node 生成发布版.cjs
node tools/check-wdi.cjs
node tools/check-maps.cjs
```

生成的站点位于 `economic-atlas/dist/`。检查脚本会核对发布版与源数据是否一致，并检查年份、指标、国家代码和地图数据。

## 维护与贡献

| 文件 | 用途 |
| --- | --- |
| [data/countries.js](data/countries.js) | 国家索引、指标代码和单位、按年份排列的 WDI 数据 |
| [data/研究档案.js](data/研究档案.js) | 地区、产业、企业及引用来源 |
| [assets/site.js](assets/site.js) 和 [assets/catalog.js](assets/catalog.js) | 地图交互、国家详情、名录、对比及 CSV 导出 |
| [tools/update-wdi.cjs](tools/update-wdi.cjs) | 从世界银行下载并校验宏观数据 |
| [tools/maps.py](tools/maps.py) | 根据地理数据重建地图，依赖与输入文件见脚本开头 |

刷新宏观数据时，先在更新脚本中确认年份范围，再联网运行 `node tools/update-wdi.cjs`，需要系统可用的 `curl`。脚本将范围中的最后一年设为默认年份。检查各年覆盖率与异常值后，重新执行上面的构建和检查命令。

欢迎通过 GitHub Issues 提交勘误。请附上国家或地区、数据年份、指标名称、页面链接和可核对的原始来源。补充企业资料时，请区分企业总部、研发中心和实际生产基地。

正式站点由 Netlify 根据 [netlify.toml](netlify.toml) 从 GitHub 的 `main` 分支自动构建。只需提交源文件，无需提交生成目录。
