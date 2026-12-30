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

### 从国家到城市

在世界地图选择国家，查看国家指标和十年走势。点击地区地图或列表进入省州页，再选一个城市就能查看当地资料。页面上方的路径可返回任意上级。也可在首页搜索中国地级地区，例如“南京”。

中国地图按行政区代码和名称匹配了 333 个地级地区，其中 325 个有 GDP。城市显示实际资料年份，不随上级所选年份推算。数据选自 [ChinaCiv, chinaciv.ai](https://chinaciv.ai/data/) 整理的公开统计（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)），保留各项原始出处。广东 21 市的主要指标采用[联合资信表 2.2](https://www.lhratings.com/uploads/file/20261116/g4faf6198f2.pdf#page=15)。其他城镇有记录时展示 GeoNames 参考人口，年份不详，不能当作所选年度的全市人口。

### 省州经济数据

目前有 **50 个国家、1,127 个地区**可查。打开[国家汇总](汇总.html)，在「研究范围」中选择「已有省州数据」，点击「省州数据」进入该国表格。点击列名排序，点击地区名查看历年数据。所选年份缺少地区 GDP 时，可按提示切换至最近有 GDP 的年份。

国家页可下载该国所有地区的 2016–2025 年 CSV，地区页可单独下载。表格下方可展开指标来源，CSV 同时记录单位、口径、来源及核对日期。时间范围外和原表未提供的数值均留空。

| 批次 | 地区及年份 | 官方数据与范围 |
| --- | --- | --- |
| 1 | 中国 34 个省级地区，2016–2025 | [国家统计局《中国统计年鉴》](https://www.stats.gov.cn/sj/ndsj/)。内地 31 个省区市收录 GDP、人口、产业、收入与消费等。港澳台按各自章节的货币、人口定义和指标单列。 |
| 1 | 美国 50 州和哥伦比亚特区，2016–2025 | [美国经济分析局](https://www.bea.gov/data/gdp/gdp-state) SAGDP1、SAGDP2、SAGDP11 和 SAINC1。包括现价和实际 GDP、实际增速、分行业增加值、年中人口和个人收入。 |
| 2 | 德国 16 个联邦州，2016–2025 | [德国各州国民经济核算工作组](https://www.statistikportal.de/de/vgrdl/ergebnisse-laenderebene/bruttoinlandsprodukt-bruttowertschoepfung) R1B1。包括 GDP、人均 GDP、实际增速、年平均人口、境内就业和分行业增加值。 |
| 3 | [加拿大](北美洲/加拿大.html#regional) 13 个省和地区，2016–2025 | 加拿大统计局[省区支出法 GDP](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610022201)和[年中人口](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710000501)。分别列出对外贸易与省际贸易。 |
| 3 | [日本](亚洲/日本.html#regional) 47 个都道府县，2016–2023 财政年度 | [日本内阁府县民经济计算](https://www.esri.cao.go.jp/jp/sna/data/data_list/kenmin/files/contents/main_2023.html)总括表和主要系列表。年份取财政年度起始年，提供名义及实际 GDP、人口、就业、县民所得和产业增加值。 |
| 3 | [巴西](南美洲/巴西.html#regional) 26 个州和联邦区，2016–2024 | [巴西地理统计局地区账户](https://ftp.ibge.gov.br/Contas_Regionais/2024/xls/)专题表 1–4、7。按链式物量指数计算实际增速，行业占比以总增加值为分母。 |
| 3 | 欧盟统计局覆盖的另外 19 国、507 个地区，2016 年起 | [地区 GDP](https://ec.europa.eu/eurostat/databrowser/view/nama_10r_3gdp/default/table?lang=en)、[年初人口](https://ec.europa.eu/eurostat/databrowser/view/demo_r_pjanaggr3/default/table?lang=en)、[增加值](https://ec.europa.eu/eurostat/databrowser/view/nama_10r_3gva/default/table?lang=en)、[就业](https://ec.europa.eu/eurostat/databrowser/view/nama_10r_3empers/default/table?lang=en)及部分地区的[实际增速](https://ec.europa.eu/eurostat/databrowser/view/nama_10r_2gvagr/default/table?lang=en)。 |
| 4 | [意大利](欧洲/意大利.html#regional) 103 个地区、[希腊](欧洲/希腊.html#regional) 13 个大区、[塞尔维亚](欧洲/塞尔维亚.html#regional) 25 个统计区 | [欧盟统计局地区账户](https://ec.europa.eu/eurostat/databrowser/view/nama_10r_3gdp/default/table?lang=en)。希腊和撒丁岛 GDP 至 2024 年，意大利其余地区及塞尔维亚至 2023 年。 |
| 4 | [澳大利亚](大洋洲/澳大利亚.html#regional) 8、[墨西哥](北美洲/墨西哥.html#regional) 32、[智利](南美洲/智利.html#regional) 16、[哥伦比亚](南美洲/哥伦比亚.html#regional) 33、[秘鲁](南美洲/秘鲁.html#regional) 25 个地区，GDP 为 2016–2023 年 | [经合组织地区 GDP](https://data-explorer.oecd.org/vis?df%5Bag%5D=OECD.CFE.EDS&df%5Bid%5D=DSD_REG_ECO%40DF_GDP&df%5Bvs%5D=2.0)（DF_GDP 2.0，TL2）。包括本币和美元 GDP、人均 GDP、购买力平价人均 GDP、人口及部分地区就业。 |
| 4 | [韩国](亚洲/韩国.html#regional) 17、[新西兰](大洋洲/新西兰.html#regional) 14 个地区，GDP 为 2016–2022 年 | 同一经合组织数据集，韩国按 TL3、新西兰按 TL2。人口和就业年份单独核对。 |
| 4 | [马来西亚](亚洲/马来西亚.html#regional) 13 州及 3 个联邦直辖区，2016–2025 年 | 马来西亚统计局 [分州实际 GDP](https://open.dosm.gov.my/data-catalogue/gdp_state_real_supply)和[人口](https://open.dosm.gov.my/data-catalogue/population_state)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。金额按 2015 年不变价计。布城 GDP 自 2023 年单列，此前计入吉隆坡，人口分列。 |
| 5 | [英国](欧洲/英国.html#regional) 12 个地区，2016–2023 | [经合组织 DF_GDP 2.0](https://data-explorer.oecd.org/vis?df%5Bag%5D=OECD.CFE.EDS&df%5Bid%5D=DSD_REG_ECO%40DF_GDP&df%5Bvs%5D=2.0) TL2。英格兰九区及苏格兰、威尔士、北爱尔兰。就业至 2021 年，末年为估计值。 |
| 5 | [爱尔兰](欧洲/爱尔兰.html#regional) 8、[爱沙尼亚](欧洲/爱沙尼亚.html#regional) 5、[马耳他](欧洲/马耳他.html#regional) 2、[北马其顿](欧洲/北马其顿.html#regional) 8、[斯洛文尼亚](欧洲/斯洛文尼亚.html#regional) 12、[葡萄牙](欧洲/葡萄牙.html#regional) 9 个统计区，2016–2024 | [欧盟统计局地区账户](https://ec.europa.eu/eurostat/databrowser/product/view/nama_10r_3gdp?lang=en)。爱尔兰中西部和西南部 2016–2017 年、中东部和中部 2018 年部分指标保密，保留空值。 |
| 5 | [拉脱维亚](欧洲/拉脱维亚.html#regional) 5 个统计区，2016–2023。[挪威](欧洲/挪威.html#regional) 6 个本土统计区，2016–2021 | 同一欧盟统计局数据集。挪威部分行业未单列，未含斯瓦尔巴和扬马延。 |
| 6 | [乌兹别克斯坦](亚洲/乌兹别克斯坦.html#regional) 14 个地区，2016–2025 | 国家统计委员会的[现价 GDP](https://siat.stat.uz/data/1299/?lang=en)、[实际增长指数](https://siat.stat.uz/data/658/?lang=en)、[常住人口](https://siat.stat.uz/data/246/?lang=en)和[人均 GDP](https://siat.stat.uz/data/660/?lang=en)。人口按 2026 年普查回溯修订。 |
| 6 | [哈萨克斯坦](亚洲/哈萨克斯坦.html#regional) 20 个地区，2016–2025 | [国家统计局地区账户表 1、2、6](https://stat.gov.kz/en/industries/economy/national-accounts/dynamic-tables/)。剔除重复的旧南哈萨克斯坦州。阿拜、杰特苏、乌勒套三州总量和增速始于 2021 年，人均值始于 2022 年。 |
| 6 | [吉尔吉斯斯坦](亚洲/吉尔吉斯斯坦.html#regional) 9 个地区，2020–2024 | 国家统计委员会的[现价地区生产总值](https://stat.gov.kg/en/opendata/category/29/)及[人均值](https://stat.gov.kg/en/opendata/category/28/)。中文地名及年度整理沿用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 许可。 |
| 6 | [格鲁吉亚](亚洲/格鲁吉亚.html#regional) 11 个地区，2016–2025 | 国家统计局[分地区核算表](https://geostat.ge/media/85202/GDP.xlsx)和[人口表](https://geostat.ge/media/83998/Population.xlsx)。分列市场价 GDP、基本价总增加值、20 个行业、产品税和补贴及年初人口。 |
| 6 | [南非](非洲/南非.html#regional) 9 省，2019–2025 | [南非统计局 P0441.2 表 1、2](https://www.statssa.gov.za/publications/P04412/P044122025.pdf)。现价 GDP、全国份额、2022 年不变价 GDP 和实际增速。2018 年转录数与全国合计不符，暂不收录。 |

[统计区与地图对照表](tools/region-map-parts.json)列出跨多个地图单元的地区和名称不同的地区。多个地图单元可指向同一张地区表，下载时该地区每年只出现一次。空列表表示区划无法准确对应，保留表格、搜索和下载入口。拉脱维亚全部统计区、葡萄牙的 6 个统计区、哈萨克斯坦的 8 个地区及吉尔吉斯斯坦的奥什州和奥什市按此方式处理。

欧盟统计局的年初人口均收录至 2025 年，塞尔维亚从 2017 年开始。第三批中法国、土耳其、罗马尼亚、保加利亚、克罗地亚、瑞典、匈牙利、芬兰、波兰、捷克、荷兰、比利时、立陶宛、奥地利、斯洛伐克、丹麦的地区 GDP 至 2024 年，西班牙、阿尔巴尼亚至 2023 年，瑞士至 2022 年。金额采用欧盟统计局发布的现价欧元，部分国家另列本币 GDP。各指标的最新可用年份可能不同。

意大利撒丁岛按 ITG2 单列全岛，其他 102 个地区按 NUTS 3 收录。意大利部分省份的六大行业增加值合计与公布总额最多相差 500 万欧元，两者均保留原值。希腊阿索斯山不单列。塞尔维亚仅显示原表有数据的 25 个统计区。

经合组织数据按[地区代码对照表](tools/oecd-regions.json)关联。按原表年度，用 2020 年不变价本币 GDP 计算同比增速，2015 年仅用作基期。秘鲁利马的两块地图区域共用 PE15，新西兰塔斯曼、尼尔逊、马尔堡共用 NZ21。新西兰就业区划与 GDP 不完全一致，未导入就业。韩国世宗市 2016 年就业原表为零，缺少独立就业数佐证，留空。

按[地区代码对照表](tools/eurostat-regions.json)关联地图。荷兰收录欧洲部分 12 省，芬兰未含奥兰群岛，匈牙利的州内城市不另计。波兰马佐夫舍省使用 PL9。西班牙巴利阿里群岛、拉斯帕尔马斯省、圣克鲁斯-德特内里费省按所属岛区合计，只有全部分项齐全时才加总，人均值留空。

内地各年 GDP 使用次年年鉴表 3-9，实际增速由“上年＝100”的不变价指数减 100 得到。历年数据可能因经济普查等修订而与最新回溯序列不同。2018 年该表未列的分行业数据、台湾省所选原表未列的人均 GDP 和实际增速，以及 BEA 以 (L) 标记的极小值均留空。原表明确列出的零值保留。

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
node tools/check-regions.cjs
```

生成的站点位于 `economic-atlas/dist/`。发布版按国家拆分省州表和城镇点位。首页加载地区名称索引和中国地级地区数据。检查脚本核对发布版、年份、指标、行政区代码和地图关联。

## 维护与贡献

| 文件 | 用途 |
| --- | --- |
| [data/countries.js](data/countries.js) | 国家索引、指标代码和单位、按年份排列的 WDI 数据 |
| [data/研究档案.js](data/研究档案.js) | 地区、产业、企业及引用来源 |
| [data/regional.js](data/regional.js) | 省州指标、地图关联、年度数据、口径和官方原表 |
| [tools/import-cities.cjs](tools/import-cities.cjs) | 下载 [ChinaCiv JSON](https://chinaciv.ai/data/cities-open.json) 后执行 `node tools/import-cities.cjs 文件路径`，生成中国城市数据 |
| [data/city-index.js](data/city-index.js) | 城镇坐标、参考人口及代码。与地图同步生成，也可用 `python tools/maps.py 地图源目录 --places-only` 单独刷新，再运行城市导入脚本 |
| [tools/import-regions.py](tools/import-regions.py) | 导入已核对的省州原表，使用 Python 3.11+、NumPy、Pillow、openpyxl 和 xlrd |
| [assets/site.js](assets/site.js) 和 [assets/catalog.js](assets/catalog.js) | 地图交互、国家详情、名录、对比及 CSV 导出 |
| [tools/update-wdi.cjs](tools/update-wdi.cjs) | 从世界银行下载并校验宏观数据 |
| [tools/maps.py](tools/maps.py) | 根据地理数据重建地图，依赖与输入文件见脚本开头 |

刷新宏观数据时，先在更新脚本中确认年份范围，再联网运行 `node tools/update-wdi.cjs`，需要系统可用的 `curl`。脚本将范围中的最后一年设为默认年份。检查各年覆盖率与异常值后，重新执行上面的构建和检查命令。

复核省州快照可运行 `python tools/import-regions.py --download`。原表缓存到 `economic-atlas/raw/`，不随网站发布。中国内地表按已核对的数字字形识别，港澳台分表按原表抄录。美国、加拿大、马来西亚和经合组织读取 CSV，德国、日本、格鲁吉亚、哈萨克斯坦读取 XLSX，乌兹别克斯坦、吉尔吉斯斯坦读取 JSON，南非使用[原表转录数](tools/za-provincial.json)并核对全国合计，巴西读取 XLS，欧盟统计局读取压缩 TSV。经合组织接口通过系统 `curl` 下载，按行排序后校验，避免接口返回顺序变化影响复核。脚本用 `tools/region-sources.json` 校验原文件，官方链接换版后需先核对新表结构和缺失标记，再更新版本和校验值。常规发布直接读取已入库的快照，无需联网。

欢迎通过 GitHub Issues 提交勘误。请附上国家或地区、数据年份、指标名称、页面链接和可核对的原始来源。补充企业资料时，请区分企业总部、研发中心和实际生产基地。

正式站点由 Netlify 根据 [netlify.toml](netlify.toml) 从 GitHub 的 `main` 分支自动构建。只需提交源文件，无需提交生成目录。
