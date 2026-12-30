# 全球经济发展名录

[正式站点](https://global-economic-atlas.netlify.app/) 由 Netlify 从 GitHub 的 `main` 分支构建。只维护本仓库的源文件。发布目录 `economic-atlas/dist` 由构建脚本生成，无需提交或另行发布。

## 国家宏观数据

[国家汇总](https://global-economic-atlas.netlify.app/countries.html) 支持按年份、洲和指标组筛选排序。下载的 CSV 包含筛选国家的所有年份和指标，按国家三字码与年度唯一标识。缺失数字留空。

数据来自[世界银行世界发展指标](https://databank.worldbank.org/source/world-development-indicators)（WDI，来源编号 2）。`data/countries.js` 中的 `wdi.fields` 依次记录字段名、指标代码、中文名、单位和分组。每个国家的 `series` 按 `wdi.years` 顺序存储原值。不同国家和指标的统计范围可能不同。人均 GDP 使用 WDI 独立序列。

## 更新与检查

使用 Node.js 24，在仓库根目录执行。仅刷新世界银行数据时需要联网和 curl。先检查 `tools/update-wdi.cjs` 的年份范围和默认年份，再运行 `node tools/update-wdi.cjs`。脚本检查指标版本、重复记录和各年覆盖率，按国家代码匹配，保留名录内未匹配的国家。核对缺失和异常值后再提交。

日常构建使用已提交的快照，无需访问世界银行。

```sh
node 生成发布版.cjs
node tools/check-wdi.cjs
node tools/check-maps.cjs
```

在浏览器打开 `index.html` 可离线预览。产业与企业研究档案在 `data/研究档案.js`，资料年份与宏观数据年份分别标注。
