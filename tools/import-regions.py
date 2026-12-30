"""Import the reviewed 2016–25 releases from the repository root.
Python 3.11+, numpy, Pillow, openpyxl, xlrd. Use --download to populate the local cache.
"""
import csv
import gzip
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
from urllib.request import urlopen
from zipfile import ZipFile

import numpy as np
import openpyxl
import xlrd
from PIL import Image

cache = Path("economic-atlas/raw")
cache.mkdir(parents=True, exist_ok=True)
years = range(2016, 2026)
nbs = "https://www.stats.gov.cn/sj/ndsj/"
bea = "https://apps.bea.gov/regional/zip/"
vgr = "https://www.statistikportal.de/sites/default/files/2026-03/vgrdl_r1b1_bs2025.xlsx"
files = {"us": bea+"SAGDP.zip", "usinc": bea+"SAINC.zip", "de.xlsx": vgr}


for table in ("17100005","36100222"):
    files[f"ca-{table}.zip"] = f"https://www150.statcan.gc.ca/n1/tbl/csv/{table}-eng.zip"
jp = "https://www.esri.cao.go.jp/jp/sna/data/data_list/kenmin/files/contents/"
for table in (2,5,7,9,10,"syuyo1"):
    key = f"soukatu{table}" if isinstance(table,int) else table
    files[f"jp-{table}.xlsx"] = f"{jp}tables/2023/{key}.xlsx"
files["br.zip"] = "https://ftp.ibge.gov.br/Contas_Regionais/2024/xls/Especiais_2010_2024_xls.zip"
eu_tables = {k:"nama_10r_"+k for k in ("3gdp","2gvagr","3gva","3empers")}
eu_tables["pop"] = "demo_r_pjanaggr3"
for key,table in eu_tables.items():
    files[f"eu-{key}.gz"] = ("https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/"
                             +table+"?format=TSV&compressed=true")
files["my.csv"] = "https://storage.dosm.gov.my/gdp/gdp_state_real_supply.csv"
files["my-pop.csv"] = "https://storage.dosm.gov.my/population/population_state.csv"
oecd_map = json.loads(Path("tools/oecd-regions.json").read_text(encoding="utf8"))
oecd_api = "https://sdmx.oecd.org/public/rest/data/OECD.CFE.EDS,DSD_REG_ECO@DF_GDP,2.0/"
oecd_tables = {"gdp-tl2.csv": ("TL2", set(oecd_map)-{"GBR","KOR"}),
               "gdp-tl3.csv": ("TL3", {"KOR"}), "gdp-tl2-gbr.csv": ("TL2", {"GBR"})}
for filename,(level,parents) in oecd_tables.items():
    codes = sorted(code for c in parents for code in oecd_map[c])
    files[filename] = oecd_api+f"A.{level}."+"+".join(codes)+".....?startPeriod=2015&endPeriod=2025&format=csvfile"

for n in [1299,658,246,660]:
    files[f"uz-{n}.json"] = f"https://api.siat.stat.uz/media/uploads/sdmx/sdmx_data_{n}.json"
for n in [81471,39181,39178]:
    files[f"kz-{n}.xlsx"] = f"https://stat.gov.kz/api/iblock/element/{n}/file/en/"
kg = "https://stat.gov.kg/en/opendata/category/"
files["kg-gdp.json"] = kg+"29/json"
files["kg-pc.json"] = kg+"28/json"
files["ge.xlsx"] = "https://geostat.ge/media/85202/GDP.xlsx"
files["ge-pop.xlsx"] = "https://geostat.ge/media/83998/Population.xlsx"


def china_url(edition, table):
    return f"{nbs}{edition}/html/{table}.jpg"


def gdp_table(y):
    return "CH0309" if y < 2018 else "C0309" if y < 2020 else "C03-09"


for y in years:
    files[f"{y+1}-{gdp_table(y)}.jpg"] = china_url(y+1, gdp_table(y))
for edition in (2021, 2026):
    for table in ("C06-18", "C06-20", "C26-01", "C27-01", "C28-01"):
        files[f"{edition}-{table}.jpg"] = china_url(edition, table)
for table in ("C02-05", "C02-06", "C26-10", "C27-07", "C28-06"):
    files[f"2026-{table}.jpg"] = china_url(2026, table)

# Never apply a fixed layout, glyph templates or manual transcriptions to a changed release.
hashes = json.loads(Path("tools/region-sources.json").read_text(encoding="utf8"))
def checksum(name, content):
    # The SDMX service can return the same observations in a different order.
    if name.startswith("gdp-tl"):
        content = b"\n".join(sorted(content.splitlines()))
    return hashlib.sha256(content).hexdigest()


for name, url in files.items():
    file = cache/name
    if "--download" in sys.argv and not file.exists():
        if url.startswith(oecd_api):
            content = subprocess.check_output(["curl","-fsSL","--max-time","300",url])
        else:
            with urlopen(url, timeout=300) as response:
                content = response.read()
        if checksum(name,content) != hashes[name]:
            raise ValueError(f"请复核新版原表 {url}")
        file.write_bytes(content)
    if checksum(name,file.read_bytes()) != hashes[name]:
        raise ValueError(f"原表与已核对版本不符 {url}")


def runs(mask):
    edges = np.flatnonzero(np.diff(np.r_[False, mask, False]))
    return zip(edges[::2], edges[1::2])


def read_digits(name):
    # The 31 province rows have 10-pixel high figures. Ignore region labels and headings.
    pixels = np.asarray(Image.open(cache/name).convert("L"))[:, 90:]
    lines = [(a,b) for a,b in runs((pixels < 150).sum(1) > 3) if b-a == 10]
    for a,b in lines[-31:]:
        row = pixels[a:b]
        chars = []
        end = 0
        for left,right in runs((row < 125).any(0)):
            if chars and left-end > 9:
                chars.append(" ")
            end = right
            # Two touching digits each occupy six columns.
            for i in range(left, right, 6):
                glyph = row[:, i:min(i+6, right)].astype(float)
                chars.append("." if glyph.shape[1] <= 2 else glyph)
        yield chars


# Label glyphs from verified Beijing and Hebei rows (same typesetting across all years).
templates = {}
for name, sample in [
    ("2026-C03-09.jpg", "52073.4 109.2 7187.4 44776.9 111.5 6126.5 1184.3 3105.2 1343.1 437.8 8668.2 4999.2 26097.6 238705 0.2 13.8 86.0 105.4 99.3 103.5 105.8 105.6"),
    ("2026-C02-05.jpg", "2195 2194 2192 2190 2189 2189 2184 2186 2183 2180")
]:
    for h,c in zip(next(read_digits(name)), sample, strict=True):
        if isinstance(h, str):
            assert h == c
        else:
            templates.setdefault(h.shape, []).append((c,h))


# The final 2 in Hebei's 16632 has a narrower glyph.
templates[10,5].append(("2", list(read_digits("2019-C0309.jpg"))[2][30]))
templates = {shape: (np.array([t for c,t in items]), np.array([c for c,t in items]))
             for shape,items in templates.items()}


def decode(h):
    if isinstance(h, str):
        return h
    samples, labels = templates[h.shape]
    error = np.mean(abs(samples-h), axis=(1,2))
    digit = labels[error.argmin()]
    assert error.min() < 6 and np.all((labels == digit) | (error > 12))
    return digit


def table_rows(edition, table, count):
    data = []
    for chars in read_digits(f"{edition}-{table}.jpg"):
        text = "".join(map(decode, chars)).removeprefix(". ")  # 2017 left rule
        values = [float(s) for s in text.split()]
        assert len(values) == count
        data.append(values)
    assert len(data) == 31
    return data


groups = []


def group(parent, title, fields, notes, sources):
    rows = []
    groups.append(dict(parent=parent, title=title, fields=fields, notes=notes,
                       sources=sources, rows=rows))
    return rows


def ref(edition, code, label):
    return [f"《中国统计年鉴》{edition} · {label}", china_url(edition, code)]


def china_refs(y):
    edition = 2021 if y < 2019 else 2026
    return [ref(y+1, gdp_table(y), "3-9 地区生产总值"),
            ref(2026, "C02-05", "2-5 年末人口"), ref(2026, "C02-06", "2-6 城镇人口比重"),
            ref(edition, "C06-18", "6-18 人均可支配收入"), ref(edition, "C06-20", "6-20 人均消费支出")]


def mainland():
    areas = "BJ北京市 TJ天津市 HE河北省 SX山西省 NM内蒙古自治区 LN辽宁省 JL吉林省 HL黑龙江省 SH上海市 JS江苏省 ZJ浙江省 AH安徽省 FJ福建省 JX江西省 SD山东省 HA河南省 HB湖北省 HN湖南省 GD广东省 GX广西壮族自治区 HI海南省 CQ重庆市 SC四川省 GZ贵州省 YN云南省 XZ西藏自治区 SN陕西省 GS甘肃省 QH青海省 NX宁夏回族自治区 XJ新疆维吾尔自治区".split()
    sectors = "第一产业 第二产业 第三产业 农林牧渔业 工业 建筑业 批发和零售业 交通运输、仓储和邮政业 住宿和餐饮业 金融业 房地产业 其他".split()
    fields = ["GDP / 亿元", "实际增速 / %", "年末人口 / 万人", "人均 GDP / 元", "城镇人口比重 / %",
              "人均可支配收入 / 元", "人均消费支出 / 元"]
    fields += [s+"占比 / %" for s in sectors[:3]] + [s+"增加值 / 亿元" for s in sectors]
    fields += [s+"实际增速 / %" for s in sectors[:3]+["人均 GDP"]]
    rows = group("CHN", "内地 31 个省区市", fields,
        "国家统计局 · 金额为现价人民币。GDP 采用次年年鉴所载当期值，可能含初步核算数，未追溯后续修订。实际增速为不变价指数减 100。三次产业与分行业为两种分类。2018 年表 3-9 未列分行业明细。",
        {y: china_refs(y) for y in years})
    pop = table_rows(2026, "C02-05", 10)
    urban = table_rows(2026, "C02-06", 10)
    income = {(ed,code): table_rows(ed, code, 7) for ed in (2021,2026) for code in ("C06-18","C06-20")}
    for area in areas:
        rows.append(dict(id="CN-"+area[:2], name=area[2:], values=[]))
    for i,y in enumerate(years):
        ed = 2021 if y < 2019 else 2026
        data = table_rows(y+1, gdp_table(y), 13 if y == 2018 else 22)
        for j,r in enumerate(data):
            assert abs(sum(r[1:4])-r[0]) < 0.11
            assert all(abs(r[k+1]/r[0]*100-r[-8+k]) < 0.081 for k in range(3))
            if y != 2018:
                assert abs(sum(r[4:13])-r[0]) < 0.31
            ix = [round(v-100, 1) for v in r[-5:]]
            household = [income[ed,code][j][y-ed+7] for code in ("C06-18","C06-20")]
            rows[j]["values"].append([r[0],ix[0],pop[j][i],r[-9],urban[j][i]] + household +
                                     r[-8:-5] + r[1:4] + (r[4:-9] or [None]*9) + ix[1:])


def other_regions():
    # Transcribed directly from the separate yearbook chapters. Keep the original units.
    for code, name, currency, section, number, series in [
        ("HK","香港特别行政区","港元",26,"10",[
            [24906,26596,28354,28450,26758,28680,28089,29812,31865,33298],
            [2.2,3.8,2.8,-1.7,-6.5,6.5,-3.7,3.2,2.6,3.6],
            [733.7,739.2,745.1,750.7,748.2,741.3,734.6,753.6,752.4,749.9],
            [339476,359737,380462,378937,357679,386879,382369,395591,423509,444044]]),
        ("MO","澳门特别行政区","澳门元",27,"07",[
            [3595,4036.8,4446,4440.8,2019.6,2452.4,2010.6,3679,3975.6,4180.4],
            [-0.7,9.9,6.4,-2.5,-54.4,22.5,-19,75.3,7.8,4.7],
            [65.3,64.8,65.9,67.2,68.5,68.3,67.7,67.9,68.7,68.6],
            [556627,622010,673387,659361,296417,358986,296549,542431,579533,607263]]),
        ("TW","台湾省","新台币",28,"06",[
            [175553,180124,184200,189741,200238,217733,228204,235983,257371,286984],
            [None]*10, [2354,2357,2359,2360,2356,2338,2326,2342,2340,2330], [None]*10,
            [1.87,1.83,1.71,1.69,1.58,1.45,1.41,1.49,1.46,1.43],
            [36.87,37.32,37.16,36.39,38.66,40.78,39.46,38,39.62,42.86],
            [32.22,33.04,33.05,32.02,33.81,36.37,36.55,34.12,35.56,38.02],
            [61.27,61.08,61.24,61.28,58.86,57.77,58.91,59,58.49,54.37]])]:
        pop = "户籍登记人口" if code == "TW" else "年中人口"
        fields = ["GDP / 亿"+currency,"实际增速 / %",pop+" / 万人","人均 GDP / "+currency]
        if code == "TW":
            fields += ["农业占比 / %","工业占比 / %","其中制造业占比 / %","服务业占比 / %"]
        refs = {y:[ref(2026, f"C{section}-{number}", f"{section}-{int(number)} 本地生产总值"),
                   ref(2021 if y <= 2020 else 2026, f"C{section}-01", f"{section}-1 人口")] for y in years}
        rows = group("CHN", name, fields, f"国家统计局 · 本地生产总值按现价{currency}计，人口采用{pop}。", refs)
        rows.append(dict(id="CN-"+code, name=name, values=list(zip(*series,strict=True))))


def number(v):
    if v in (None, "", "(NA)", "(D)", "(L)", "(NM)", ".", "...", "–", "-"):
        return None
    n = float(v)
    return int(n) if n.is_integer() else n


def usa():
    areas = "AL亚拉巴马州 AK阿拉斯加州 AZ亚利桑那州 AR阿肯色州 CA加利福尼亚州 CO科罗拉多州 CT康涅狄格州 DE特拉华州 DC华盛顿哥伦比亚特区 FL佛罗里达州 GA佐治亚州 HI夏威夷州 ID爱达荷州 IL伊利诺伊州 IN印第安纳州 IA艾奥瓦州 KS堪萨斯州 KY肯塔基州 LA路易斯安那州 ME缅因州 MD马里兰州 MA马萨诸塞州 MI密歇根州 MN明尼苏达州 MS密西西比州 MO密苏里州 MT蒙大拿州 NE内布拉斯加州 NV内华达州 NH新罕布什尔州 NJ新泽西州 NM新墨西哥州 NY纽约州 NC北卡罗来纳州 ND北达科他州 OH俄亥俄州 OK俄克拉荷马州 OR俄勒冈州 PA宾夕法尼亚州 RI罗得岛州 SC南卡罗来纳州 SD南达科他州 TN田纳西州 TX得克萨斯州 UT犹他州 VT佛蒙特州 VA弗吉尼亚州 WA华盛顿州 WV西维吉尼亚州 WI威斯康星州 WY怀俄明州".split()
    lines = {"SAGDP2": [1,3,6,10,11,12,34,35,36,45,50,59,68,75,82,83],
             "SAGDP11": [1], "SAINC1": [2,3,1], "SAGDP1": [1,3]}
    data, names = {}, {}
    for table, codes in lines.items():
        with ZipFile(cache/("usinc" if table == "SAINC1" else "us")) as z:
            name, = [n for n in z.namelist() if n.startswith(table+"__ALL_AREAS_") and n.endswith(".csv")]
            records = csv.DictReader(io.StringIO(z.read(name).decode("latin1")), skipinitialspace=True)
            for r in records:
                fips = r["GeoFIPS"]
                if not (fips.isdigit() and 0 < int(fips) <= 56000):
                    continue
                state = r["GeoName"].removesuffix(" *")
                assert names.setdefault(fips, state) == state
                code = int(r["LineCode"])
                if code in codes:
                    assert (fips,table,code) not in data
                    data[fips,table,code] = [number(r[str(y)]) for y in years]
    sectors = "农林渔猎业 采矿及油气开采 公用事业 建筑业 制造业 批发业 零售业 运输及仓储业 信息业 金融保险及房地产租赁 专业和商业服务 教育医疗和社会救助 文娱住宿及餐饮 其他服务 政府及政府企业".split()
    fields = ["GDP / 百万美元","实际增速 / %","年中人口 / 人","人均个人收入 / 美元","个人收入 / 百万美元",
              "实际 GDP / 百万链式 2017 年美元"] + [s+"增加值 / 百万美元" for s in sectors]
    rows = group("USA", "50 州及哥伦比亚特区", fields,
        "美国经济分析局（BEA）· 2026-09-30 版。GDP 和行业增加值为现价，实际增速取 SAGDP11 第 1 行。人口为人口普查局年中估计。人均个人收入取 SAINC1 第 3 行，与人均 GDP 口径不同。原表以 (L) 标示的极小值留空。",
        [["BEA · SAGDP1、2、11 产出与行业（ZIP）", files["us"]],
         ["BEA · SAINC1 人口与收入（ZIP）", files["usinc"]]])
    for area,f in zip(areas, sorted(names), strict=True):
        assert data[f,"SAGDP2",1] == data[f,"SAGDP1",3]
        cols = [data[f,"SAGDP2",1],data[f,"SAGDP11",1],*[data[f,"SAINC1",i] for i in lines["SAINC1"]],
                data[f,"SAGDP1",1],*[data[f,"SAGDP2",i] for i in lines["SAGDP2"][1:]]]
        rows.append(dict(id="US-"+area[:2], name=area[2:], en=names[f], values=list(zip(*cols,strict=True))))


def germany():
    areas = "BW巴登－符腾堡 BY巴伐利亚 BE柏林 BB勃兰登堡 HB不来梅 HH汉堡 HE黑森 MV梅克伦堡－前波美拉尼亚 NI下萨克森 NW北莱茵－威斯特法伦 RP莱茵兰－普法尔茨 SL萨尔 SN萨克森 ST萨克森－安哈尔特 SH石勒苏益格-荷尔斯泰因 TH图林根".split()
    sheets = ["1.1","6.1","13.","3.3","11.1","2.1","2.2","2.3","2.3.1.2","2.3.2","2.4"]
    fields = ["GDP / 百万欧元","实际增速 / %","年平均人口 / 千人","人均 GDP / 欧元","境内就业人数 / 千人",
              "总增加值 / 百万欧元","农林渔业增加值 / 百万欧元","工业含建筑业增加值 / 百万欧元",
              "其中制造业 / 百万欧元","其中建筑业 / 百万欧元","服务业增加值 / 百万欧元"]
    rows = group("DEU","16 个联邦州",fields,
        "德国各州国民经济核算工作组 · 2025 年核算版。GDP 与增加值为现价，实际增速按链式价格调整。总增加值不含产品税净额。制造业、建筑业已计入工业。",
        [["VGRdL · R1B1 表 1.1、6.1、13、3.3、11.1、2.1–2.4（XLSX）",vgr]])
    book = openpyxl.load_workbook(cache/"de.xlsx", read_only=True, data_only=True)
    tables = []
    for key in sheets:
        raw = list(book[key].values)
        if not tables:
            states = raw[2][1:17]
        assert states == raw[2][1:17]
        # First block only. Later blocks repeat the years for shares and indices.
        table = {}
        for r in raw[5:]:
            if r[0] in years:
                table[r[0]] = list(map(number,r[1:17]))
            if r[0] == 2025:
                break
        assert list(table) == list(years)
        tables.append(table)
    for j,area in enumerate(areas):
        values = [[t[y][j] for t in tables] for y in years]
        rows.append(dict(id="DE-"+area[:2], name=area[2:], values=values))
    book.close()


def canada():
    areas = "NL纽芬兰-拉布拉多 PE爱德华王子岛 NS新斯科舍 NB新不伦瑞克 QC魁北克 ON安大略省 MB曼尼托巴 SK萨斯喀彻温 AB阿尔伯塔省 BC不列颠哥伦比亚 YT育空 NT西北地区 NU努纳武特".split()
    codes = dict(zip("10 11 12 13 24 35 46 47 48 59 60 61 62".split(),areas,strict=True))
    spending = {1:"最终消费",2:"其中住户消费",9:"其中政府消费",10:"固定资本形成总额",
                11:"其中企业投资",19:"存货变动",23:"货物和服务出口",24:"其中对国外出口",
                27:"其中对其他省区出口",30:"货物和服务进口",31:"其中从国外进口",
                34:"其中从其他省区进口",37:"统计差额"}
    fields = ["GDP / 百万加元","实际增速 / %","7 月 1 日人口 / 人","实际 GDP / 百万链式 2017 年加元"]
    fields += [s+" / 百万加元" for s in spending.values()]
    rows = group("CAN","10 个省和 3 个地区",fields,
        "加拿大统计局 · 支出法 GDP。增速取链式 GDP 对总增速的贡献。消费、投资和贸易按现价计，进出口包含省际交易。人口为当年 7 月 1 日估计数。",
        [["加拿大统计局 · "+t,"https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid="+t.replace("-","")]
         for t in ("36-10-0222-01","17-10-0005-01")])
    data, names = {}, {}
    for table in ("36100222","17100005"):
        with ZipFile(cache/f"ca-{table}.zip") as z, z.open(table+".csv") as f:
            for r in csv.DictReader(io.TextIOWrapper(f,encoding="utf-8-sig")):
                code = r["DGUID"][9:]
                y = int(r["REF_DATE"])
                if code not in codes or y not in years:
                    continue
                if table=="17100005":
                    if r["Gender"]!="Total - gender" or r["Age group"]!="All ages":
                        continue
                    key = "pop"
                    assert r["UOM"]=="Persons"
                else:
                    item = int(r["COORDINATE"].split(".")[-1])
                    if item==38:
                        assert r["Estimates"]=="Gross domestic product at market prices"
                        key = r["Prices"]
                    elif r["Prices"]=="Current prices" and item in spending:
                        key = item
                    else:
                        continue
                assert names.setdefault(code,r["GEO"])==r["GEO"]
                assert (code,y,key) not in data
                data[code,y,key] = number(r["VALUE"])
    keys = ["Current prices","Contributions to percent change","pop","Chained (2017) dollars",*spending]
    for code,area in codes.items():
        values = [[data[code,y,k] for k in keys] for y in years]
        rows.append(dict(id="CA-"+area[:2],name=area[2:],en=names[code],values=values))


def japan():
    areas = "北海道 青森县 岩手县 宫城县 秋田县 山形县 福岛县 茨城县 栃木县 群马县 埼玉县 千叶县 东京 神奈川县 新潟县 富山县 石川县 福井县 山梨县 长野县 岐阜县 静冈县 爱知县 三重县 滋贺县 京都府 大阪府 兵库县 奈良县 和歌山县 鸟取县 岛根县 冈山县 广岛县 山口县 德岛县 香川县 爱媛县 高知县 福冈县 佐贺县 长崎县 熊本县 大分县 宫崎县 鹿儿岛县 冲绳县".split()
    sectors = "第一产业 第二产业 第三产业 制造业 建筑业 批发零售业 运输邮政业 住宿餐饮业 信息通信业 金融保险业 房地产业".split()
    fields = ["GDP / 百万日元","实际增速 / %","总人口 / 人","人均县民所得 / 千日元",
              "县民所得 / 百万日元","境内就业人数 / 人","实际 GDP / 百万链式 2015 年日元"]
    fields += [s+"增加值 / 百万日元" for s in sectors]
    rows = group("JPN","47 个都道府县（财政年度）",fields,
        "日本内阁府 · 2016–2023 财政年度，按起始年标记。实际 GDP 取 2015 年基准链式值。县民所得含企业所得等，行业与三次产业分类有重叠。",
        [["内阁府 · 县民经济计算总括表 2、5、7、9、10 和主要系列表 1",jp+"main_2023.html"]])
    tables = []
    for n in (2,9,7,5,10):
        book = openpyxl.load_workbook(cache/f"jp-{n}.xlsx",read_only=True,data_only=True)
        for sheet in (["増加率","実数"] if n==2 else ["実数"]):
            raw = list(book[sheet].values)
            assert list(raw[4][8:16])==list(range(2016,2024))
            tables.append(raw[6:53])
        book.close()
    book = openpyxl.load_workbook(cache/"jp-syuyo1.xlsx",read_only=True,data_only=True)
    for i,name in enumerate(areas):
        rows.append(dict(id=f"JP-{i+1:02}",name=name,values=[]))
    for y in years:
        if y<=2023:
            sheet, = [s for s in book if s.title.startswith(str(y))]
            raw = list(sheet.values)
            assert raw[4][63]=="県内総生産" and raw[4][8]=="製造業"
        for i,row in enumerate(rows):
            cells = [None]*len(fields)
            if y<=2023:
                r = raw[i+8]
                assert int(r[0])==i+1 and all(t[i][:2]==r[:2] for t in tables)
                growth,real,pop,income_pc,income,jobs = [t[i][y-2008] for t in tables]
                cells = [r[63],growth,pop,income_pc,income,jobs,real]
                cells += [r[j] for j in (64,65,66,8,32,33,41,42,43,46,47)]
            row["values"].append(cells)
    book.close()


def brazil():
    areas = "RO朗多尼亚州 AC阿克里州 AM亚马孙州 RR罗赖马州 PA帕拉 AP阿马帕 TO托坎廷斯 MA马拉尼昂州 PI皮奥伊州 CE塞阿腊 RN北里约格朗德 PB帕拉伊巴 PE伯南布哥 AL阿拉戈斯州 SE塞尔希培州 BA巴伊亚 MG米纳斯吉拉斯 ES圣埃斯皮里图州 RJ里约热内卢州 SP圣保罗州 PR巴拉那州 SC圣卡塔琳娜州 RS南里奥格兰德州 MS南马托格罗索州 MT马托格罗索州 GO戈亚斯 DF联邦区".split()
    sectors = "农牧业 工业 其中采掘业 其中制造业 其中公用事业 其中建筑业 服务业 其中商贸和车辆维修 其中运输仓储和邮政 其中信息通信 其中金融保险 其中房地产业 其中公共管理等 其中其他服务".split()
    fields = ["GDP / 百万雷亚尔","实际增速 / %","占全国 GDP 比重 / %","总增加值 / 百万雷亚尔"]
    fields += [s+"占总增加值 / %" for s in sectors]
    rows = group("BRA","26 个州和联邦区",fields,
        "巴西地理统计局 · 2016–2024 年现价 GDP 和增加值。实际增速按表 3 的链式物量指数同比计算。行业占比以总增加值为分母，工业含建筑业。数值保留至多三位小数。",
        [["IBGE · 地区账户专题表 1–4、7（ZIP）",files["br.zip"]]])
    with ZipFile(cache/"br.zip") as z:
        books = [xlrd.open_workbook(file_contents=z.read(f"tab{i:02}.xls")) for i in (1,2,3,4,7)]
    tables = [b.sheet_by_index(0) for b in books[:4]]
    indices = [i for i in range(6,37) if i not in (13,23,28,32)]
    for area,i in zip(areas,indices,strict=True):
        sector = books[-1].sheet_by_index(i-3)
        assert all(t.cell_value(i,0).strip().lower()==sector.cell_value(5,0).strip().lower() for t in tables)
        values = []
        for y in years:
            if y>2024:
                values.append([None]*len(fields))
                continue
            j = y-2009
            assert all(t.cell_value(3,j)==y for t in tables) and sector.cell_value(4,j)==y
            gdp,share,index,gva = [t.cell_value(i,j) for t in tables]
            growth = (index/tables[2].cell_value(i,j-1)-1)*100
            values.append([round(v,3) for v in [gdp,growth,share,gva,*sector.col_values(j,7,21)]])
        rows.append(dict(id="BR-"+area[:2],name=area[2:],values=values))


def eurostat():
    mapping = json.loads(Path("tools/eurostat-regions.json").read_text(encoding="utf8"))
    wanted = {k for m in mapping.values() for keys in m for k in keys.split("+")}
    series = {}
    for key in eu_tables:
        with gzip.open(cache/f"eu-{key}.gz","rt",encoding="utf-8-sig") as f:
            reader = csv.reader(f,delimiter="\t")
            dates = list(map(int,next(reader)[1:]))
            for dim,*cells in reader:
                unit,code = dim[2:].rsplit(",",1)
                if code not in wanted:
                    continue
                assert dim.startswith("A,") and (key,unit,code) not in series
                obs = {y:number(v.split()[0]) for y,v in zip(dates,cells,strict=True)
                       if y in years and not v.startswith(":")}
                series[key,unit,code] = obs

    def read(key,unit,codes,y):
        vs = [series.get((key,unit,c),{}).get(y) for c in codes]
        if None in vs:
            return None
        return vs[0] if len(vs)==1 else round(sum(vs),3)

    labels = {"3gdp":"现价 GDP 与人均 GDP","pop":"1 月 1 日人口","3empers":"境内就业",
              "2gvagr":"实际 GDP 增速","3gva":"行业增加值"}
    currencies = {"CZE":"捷克克朗","DNK":"丹麦克朗","SWE":"瑞典克朗","ROU":"罗马尼亚列伊",
                  "CHE":"瑞士法郎","TUR":"土耳其里拉","ALB":"阿尔巴尼亚列克","HUN":"福林","POL":"兹罗提",
                  "SRB":"塞尔维亚第纳尔","MKD":"北马其顿代纳尔","NOR":"挪威克朗"}
    scope = {"NLD":"覆盖欧洲部分 12 省。","FIN":"不含奥兰群岛。","HUN":"含布达佩斯，州数据含州内各市。",
             "POL":"马佐夫舍省按 PL9，其余省按 NUTS 2。",
             "ESP":"巴利阿里群岛和加那利两省按所辖岛区加总，未加总人均值。",
             "ITA":"撒丁岛以外按 NUTS 3 列示。撒丁岛旧省界与原表不一致，单列全岛 NUTS 2 数据。",
             "GRC":"按 13 个大区列示，阿索斯山不单列。",
             "NOR":"覆盖本土六个二级统计区，按原表区划。未计入斯瓦尔巴和扬马延及未分区部分。",
             "IRL":"按八个三级统计区列示。原表中标为保密的数值留空，其他行业仍按原表列示。",
             "MLT":"按两组岛屿统计，戈佐和科米诺合列。",
             "PRT":"使用九个二级统计区。地图仅关联能对应的阿尔加维、亚速尔和马德拉。",
             "LVA":"按五个统计区列示。地图采用旧行政区划，未关联统计区。",
             "EST":"按五个统计区列示，地图各县链接至所属统计区。",
             "SVN":"按十二个统计区列示，地图为旧市镇边界，仅用于定位。",
             "MKD":"按八个统计区列示，地图为旧市镇边界，仅用于定位。",
             "SRB":"按原表的 25 个统计区列示，年初人口自 2017 年起。"}
    island = mapping["ITA"].pop("ITG2")
    for parent,areas in [*mapping.items(),("ITA",{"ITG2":island})]:
        columns = [("GDP / 百万欧元","3gdp","MIO_EUR"),("实际增速 / %","2gvagr","B1GQ,PCH_PRE"),
                   ("1 月 1 日人口 / 人","pop","NR,T,TOTAL"),("人均 GDP / 欧元","3gdp","EUR_HAB"),
                   ("境内就业人数 / 千人","3empers","THS,EMP,TOTAL")]
        if parent in currencies:
            columns.append(("GDP / 百万"+currencies[parent],"3gdp","MIO_NAC"))
        for k,s in [("TOTAL","总"),("A","农林渔业"),("B-E","工业（不含建筑）"),("C","其中制造业"),
                    ("F","建筑业"),("G-J","商贸交通食宿及信息通信"),("K-N","金融地产及专业和行政服务"),
                    ("O-U","公共管理、教育医疗及其他服务")]:
            columns.append((s+"增加值 / 百万欧元","3gva","CP_MEUR,"+k))
        # NUTS 3 has no GDP volume series. Never substitute a parent region's growth.
        codes = [c for area in areas for c in area.split("+")]
        columns = [(s,k,u) for s,k,u in columns if any(series.get((k,u,c)) for c in codes)]
        refs = [["Eurostat · "+labels[k]+"（"+eu_tables[k]+"）",
                 "https://ec.europa.eu/eurostat/databrowser/view/"+eu_tables[k]+"/default/table?lang=en"]
                for k in labels if any(col[1]==k for col in columns)]
        notes = ("欧盟统计局 · GDP 和增加值按现价计。年初人口与人均 GDP 核算人口口径不同。"
                 "部分数据为初步值或估计值，逐项标记见原表。"+scope.get(parent,""))
        title = "撒丁岛全岛" if "ITG2" in areas else f"{len(areas)} 个地区"
        rows = group(parent,title,[s for s,k,u in columns],notes,refs)
        for area,name in areas.items():
            parts = area.split("+")
            values = [[None if len(parts)>1 and u=="EUR_HAB" else read(k,u,parts,y)
                       for _,k,u in columns] for y in years]
            rows.append(dict(id=area.replace("+","-"),name=name,values=values))


def oecd():
    currencies = {"AUS":("AUD","澳元"),"KOR":("KRW","韩元"),"MEX":("MXN","墨西哥比索"),
                  "COL":("COP","哥伦比亚比索"),"CHL":("CLP","智利比索"),"PER":("PEN","索尔"),
                  "NZL":("NZD","新西兰元"),"GBR":("GBP","英镑")}
    scope = {"GBR":"英格兰九个大区及苏格兰、威尔士、北爱尔兰。2021 年就业为估计值。地图旧区划仅用于定位。",
             "AUS":"只列六州及北领地、首都特区。",
             "KOR":"世宗市 2016 年就业原表为零，缺少可核实的独立就业数，留空。",
             "COL":"就业仅覆盖原表有数据的 24 个地区。",
             "NZL":"塔斯曼、尼尔逊和马尔堡合列。就业区划与 GDP 不完全一致，未列就业。",
             "PER":"利马按 PE15 合列，卡亚俄单列。"}
    data = {}
    for filename,(level,parents) in oecd_tables.items():
        with (cache/filename).open(encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                c,code = r["COUNTRY"],r["REF_AREA"]
                assert c in parents and code in oecd_map[c] and level == r["TERRITORIAL_LEVEL"]
                assert r["FREQ"]=="A" and r["ACTIVITY"]=="_T" and r["TERRITORIAL_TYPE"]=="_Z"
                item,price,unit = r["MEASURE"],r["PRICES"],r["UNIT_MEASURE"]
                if unit not in {"PS","XDC","XDC_PS","USD","USD_PS","USD_PPP_PS"}:
                    continue
                assert r["UNIT_MULT"] == ("6" if unit in {"XDC","USD"} else "0")
                assert r["REF_YEAR_PRICE"] == ("2020" if price=="Q" else "_Z")
                assert r["CURRENCY"] == (currencies[c][0] if unit.startswith("XDC") else "_Z" if unit=="PS" else "USD")
                key = code,int(r["TIME_PERIOD"]),item,price,unit
                estimate = (c,item,r["TIME_PERIOD"]) == ("GBR","EMP","2021")
                assert key not in data and r["OBS_STATUS"]==("E" if estimate else "A")
                data[key] = number(r["OBS_VALUE"])
    for parent,areas in oecd_map.items():
        currency = currencies[parent][1]
        level = "TL3" if parent=="KOR" else "TL2"
        fields = ["GDP / 百万"+currency,"不变价 GDP 增速 / %","人口 / 人","人均 GDP / "+currency,
                  "不变价 GDP / 百万 2020 年"+currency,"不变价人均 GDP / 2020 年"+currency,
                  "GDP / 百万美元","人均 GDP / 美元","购买力平价人均 GDP / 国际元",
                  "不变价购买力平价人均 GDP / 2020 年国际元"]
        jobs = parent not in {"NZL","PER"}
        if jobs:
            fields.append("就业人数 / 人")
        notes = (f"经合组织 · {level} 地区，按原表年度。未标不变价的金额为现价。增速按 2020 年不变价本币 GDP 同比计算，"
                 "与各国统计机构公布的地区实际增速可能不同。"+scope.get(parent,""))
        link = "https://data-explorer.oecd.org/vis?df[ag]=OECD.CFE.EDS&df[id]=DSD_REG_ECO%40DF_GDP&df[vs]=2.0"
        rows = group(parent,f"{len(areas)} 个地区",fields,notes,[["OECD · 地区 GDP、人口和就业（DF_GDP 2.0）",link]])
        for code,name in areas.items():
            values = []
            for y in years:
                def gdp(price,unit,year=y):
                    return data.get((code,year,"GDP",price,unit))
                real,prev = gdp("Q","XDC"),gdp("Q","XDC",y-1)
                growth = round((real/prev-1)*100,3) if real is not None and prev else None
                cells = [gdp("V","XDC"),growth,data.get((code,y,"POP","_Z","PS")),gdp("V","XDC_PS"),
                         real,gdp("Q","XDC_PS"),gdp("V","USD"),gdp("V","USD_PS"),
                         gdp("V","USD_PPP_PS"),gdp("Q","USD_PPP_PS")]
                if jobs:
                    cells.append(None if (code,y)==("KR054",2016) else data.get((code,y,"EMP","_Z","PS")))
                values.append(cells)
            rows.append(dict(id=code,name=name,values=values))


def malaysia():
    names = "柔佛州 吉打 吉兰丹 马六甲 森美兰 彭亨 霹雳州 玻璃市 槟城 雪兰莪 登嘉楼 沙巴 砂拉越 吉隆坡 纳闽 布城".split()
    states = ("Johor|Kedah|Kelantan|Melaka|Negeri Sembilan|Pahang|Perak|Perlis|Pulau Pinang|"
              "Selangor|Terengganu|Sabah|Sarawak|W.P. Kuala Lumpur|W.P. Labuan|W.P. Putrajaya").split("|")
    fields = ["实际 GDP / 百万林吉特","实际增速 / %","人口 / 千人"]
    fields += [s+" / 百万林吉特" for s in "农业 矿业和采石业 制造业 建筑业 服务业 进口税".split()]
    rows = group("MYS","13 州和 3 个联邦直辖区",fields,
        "马来西亚统计局 · 金额按 2015 年不变价计，增速为原表同比。2023 年起布城单列，此前计入吉隆坡，人口始终分列。"
        "未列无法划归各州的 Supra 项。人口取普查调整数或年中估计数。联邦直辖区原表未列增速。",
        [["OpenDOSM · "+s+"（CC BY 4.0）","https://open.dosm.gov.my/data-catalogue/"+k]
         for s,k in [("分州实际 GDP","gdp_state_real_supply"),("分州人口","population_state")]])
    with (cache/"my.csv").open(encoding="utf-8-sig") as f:
        data = {(r["state"],int(r["date"][:4]),r["series"],r["sector"]):number(r["value"])
                for r in csv.DictReader(f)}
    with (cache/"my-pop.csv").open(encoding="utf-8-sig") as f:
        pop = {(r["state"],int(r["date"][:4])):number(r["population"]) for r in csv.DictReader(f)
               if (r["sex"],r["age"],r["ethnicity"])==("both","overall","overall")}
    for i,(name,state) in enumerate(zip(names,states,strict=True),1):
        values = []
        for y in years:
            gdp,*sectors = [data.get((state,y,"abs",f"p{k}")) for k in range(7)]
            values.append([gdp,data.get((state,y,"growth_yoy","p0")),pop[state,y],*sectors])
        rows.append(dict(id=f"MY-{i:02}",name=name,values=values))


def uzbekistan():
    names = {"1735":"卡拉卡尔帕克斯坦自治共和国","1703":"安集延州","1706":"布哈拉州","1708":"吉扎克州",
             "1710":"卡什卡达里亚州","1712":"纳沃伊州","1714":"纳曼干州","1718":"撒马尔罕州","1722":"苏尔汉河州",
             "1724":"锡尔河州","1727":"塔什干州","1730":"费尔干纳州","1733":"花拉子模州","1726":"塔什干"}
    fields = ["GDP / 十亿苏姆","实际增速 / %","常住人口 / 千人","人均 GDP / 千苏姆"]
    tables = [1299,658,246,660]
    rows = group("UZB","12 州、自治共和国和塔什干市",fields,
        "乌兹别克斯坦国家统计委员会 · GDP 和人均 GDP 为现价，实际增速为原表同比指数减 100。"
        "常住人口按 2026 年普查回溯修订，人均 GDP 直接采用原表。塔什干市与塔什干州单列。",
        [[f"SIAT · {s}（{n}）",f"https://siat.stat.uz/data/{n}/?lang=en"]
         for s,n in zip(["地区生产总值","实际增长指数","常住人口","人均地区生产总值"],tables,strict=True)])
    data = []
    for n in tables:
        raw = json.loads((cache/f"uz-{n}.json").read_bytes())[0]["data"]
        table = {r["Code"]:r for r in raw if r["Code"] in names}
        assert table.keys()==names.keys()
        data.append(table)
    for code,name in names.items():
        values = []
        for y in years:
            gdp,index,pop,pc = (t[code][str(y)] for t in data)
            values.append([gdp,round(index-100,2),pop,pc])
        rows.append(dict(id="UZ-"+code,name=name,values=values))


def kazakhstan():
    names = {10:"阿拜州",11:"阿克莫拉州",15:"阿克托贝州",19:"阿拉木图州",23:"阿特劳州",27:"西哈萨克斯坦州",
             31:"江布尔州",33:"杰特苏州",35:"卡拉干达州",39:"库斯塔奈州",43:"克孜勒奥尔达州",47:"曼格斯套州",
             55:"巴甫洛达尔州",59:"北哈萨克斯坦州",61:"突厥斯坦州",62:"乌勒套州",63:"东哈萨克斯坦州",
             71:"阿斯塔纳市",75:"阿拉木图市",79:"奇姆肯特市"}
    fields = ["GDP / 百万坚戈","实际增速 / %","人均 GDP / 千坚戈"]
    rows = group("KAZ","17 州和 3 个城市",fields,
        "哈萨克斯坦国家统计局 · 现价金额，实际增速为物量指数减 100。旧南哈萨克斯坦州不重复计入。"
        "突厥斯坦州和奇姆肯特市的人均值从 2018 年开始。阿拜、杰特苏和乌勒套三州的总量与增速回溯至 2021 年，"
        "人均值从 2022 年开始。区划变更前后不可直接比较。旧地图未关联拆分地区，努尔苏丹为阿斯塔纳旧称。",
        [["地区生产总值、物量指数及人均值（表 1、2、6）",
          "https://stat.gov.kz/en/industries/economy/national-accounts/dynamic-tables/"]])
    def read(n,sheet):
        book = openpyxl.load_workbook(cache/f"kz-{n}.xlsx",read_only=True,data_only=True)
        raw = list(book[sheet].values)
        book.close()
        # Ignore quarter, half-year and nine-month columns. Footnote 3 marks revised 2021 data.
        labels = [2021 if x=="2021 3)" else x for x in raw[2]]
        out = {r[0]:[number(r[labels.index(y)]) for y in years] for r in raw[3:25]}
        assert out.keys()==names.keys()|{0,51}
        if n==81471:
            for i,total in enumerate(out[0]):
                assert abs(total-sum(out[k][i] or 0 for k in names))<1.1
        return out
    gdp = read(81471,"2008-2026")
    index = read(39181,"2001-2026")
    pc = read(39178,"2008-2026")
    for code,name in names.items():
        values = [[v,round(x-100,3) if x is not None else None,p]
                  for v,x,p in zip(gdp[code],index[code],pc[code],strict=True)]
        rows.append(dict(id=f"KZ-{code}",name=name,values=values))


def kyrgyzstan():
    fields = ["GDP / 百万索姆","人均 GDP / 千索姆"]
    rows = group("KGZ","7 州和 2 个城市",fields,
        "吉尔吉斯斯坦国家统计委员会 · 按现价计。奥什州与奥什市分列，旧地图未单独划分，均从表格进入。"
        "本表翻译地名并整理年度序列，沿用 CC BY-NC-SA 4.0 许可。",
        [["地区生产总值",kg+"29/"],["人均地区生产总值",kg+"28/"],
         ["CC BY-NC-SA 4.0","https://stat.gov.kg/en/ATTRIBUTION-NONCOMMERCIAL-SHAREALIKE-4-INTERNATIONAL/"]])
    data = []
    for key in ("gdp","pc"):
        raw = json.loads((cache/f"kg-{key}.json").read_bytes())["data"]
        data.append({r["title_en"].replace("с","c"):{v["key"]:v["value"] for v in r["values"]} for r in raw})
    names = {"Batken oblast":("B","巴特肯州"),"Jalal-Abat oblast":("J","贾拉拉巴德州"),
             "Yssyk-Kul oblast":("Y","伊塞克湖州"),"Naryn oblast":("N","纳伦州"),"Osh oblast":("O","奥什州"),
             "Talas oblast":("T","塔拉斯州"),"Chui oblast":("C","楚河州"),"Bishkek city":("GB","比什凯克"),
             "Osh city":("GO","奥什市")}
    for key,(code,name) in names.items():
        values = [[t[key].get(y) for t in data] for y in years]
        rows.append(dict(id="KG-"+code,name=name,values=values))


def georgia():
    codes = "TB AJ GU IM KA MM RL SZ SJ KK SK".split()
    names = ("第比利斯 阿扎尔 古利亚州 伊梅列季亚州 卡赫季州 姆茨赫塔-姆季阿涅季州 拉恰-列其呼米-下斯瓦涅季亚州 "
             "萨梅格列罗-上斯瓦涅季亚州 萨姆茨赫-扎瓦赫季州 克维莫-卡特利州 什达-卡特利州").split()
    sectors = ("农林渔业 采矿采石 制造业 电力燃气和供热 供水及废弃物处理 建筑业 批零及汽车摩托车维修 运输仓储 住宿餐饮 "
               "信息通信 金融保险 房地产 专业科技服务 行政和支持服务 公共管理国防和社保 教育 医疗和社会工作 文化体育娱乐 "
               "其他服务 家庭雇佣及自用生产").split()
    fields = ["GDP / 百万拉里","总增加值 / 百万拉里","1 月 1 日人口 / 千人","产品税 / 百万拉里","产品补贴 / 百万拉里"]
    fields += [s+"增加值 / 百万拉里" for s in sectors]
    rows = group("GEO","11 个地区",fields,
        "格鲁吉亚国家统计局 · 各地区分表按市场价列 GDP，按基本价列增加值，金额均为当年价，保留三位小数。"
        "人口为年初常住人口。仅列地区账户有数据的 11 个地区。",
        [["地区 GDP 和分行业增加值",files["ge.xlsx"]],["地区年初人口",files["ge-pop.xlsx"]]])
    book = openpyxl.load_workbook(cache/"ge.xlsx",read_only=True,data_only=True)
    population = openpyxl.load_workbook(cache/"ge-pop.xlsx",read_only=True,data_only=True)
    pop = list(population["Population"].values)
    total = list(book.worksheets[0].values)
    for i,(code,name,sheet) in enumerate(zip(codes,names,book.worksheets[1:],strict=True)):
        raw = list(sheet.values)
        assert raw[25][1].strip()=="(=) GDP at market prices"
        values = []
        for y in years:
            col = raw[1].index(y)
            people = pop[6 if i==0 else 7+i][pop[3].index(y)]
            assert abs(raw[22][col]-total[2+i][total[1].index(y)])<0.001
            values.append([round(v,3) for v in [raw[25][col],raw[22][col],people,raw[23][col],raw[24][col],
                                                *(r[col] for r in raw[2:22])]])
        rows.append(dict(id="GE-"+code,name=name,values=values))
    book.close()
    population.close()


def south_africa():
    fields = ["GDP / 百万兰特","实际增速 / %","不变价 GDP / 百万 2022 年兰特","占全国现价 GDP / %"]
    names = dict(WC="西开普省",EC="东开普省",NC="北开普省",FS="自由邦省",KZN="夸祖鲁-纳塔尔省",
                 NW="西北省",GP="豪登省",MP="普马兰加省",LP="林波波省")
    rows = group("ZAF","9 个省",fields,
        "南非统计局 · P0441.2 表 1、2。GDP 按现价计，实际增速和不变价 GDP 以 2022 年为基年。"
        "收录 2019–2025 年，2018 年原表转录合计未通过复核，暂留空。",
        [["南非分省 GDP 2025 · 表 1、2","https://www.statssa.gov.za/publications/P04412/P044122025.pdf"]])
    data = json.loads(Path("tools/za-provincial.json").read_text("utf8"))
    for code,name in names.items():
        values = [[None]*4 for y in years if y<2019]+[list(v) for v in zip(*data[code],strict=True)]
        rows.append(dict(id="ZA-"+code,name=name,values=values))


mainland()
other_regions()
usa()
germany()
canada()
japan()
brazil()
eurostat()
oecd()
malaysia()
uzbekistan()
kazakhstan()
kyrgyzstan()
georgia()
south_africa()
# An explicit empty list keeps statistics available without attaching a mismatched map.
parts = json.loads(Path("tools/region-map-parts.json").read_text("utf8"))
for g in groups:
    for row in g["rows"]:
        if row["id"] in parts:
            row["mapNames"] = parts[row["id"]]
        assert len(row["values"]) == len(years)
        for vs in row["values"]:
            assert len(vs) == len(g["fields"])
        row["values"] = [list(map(number, vs)) for vs in row["values"]]
    print(g["title"], len(g["rows"]), len(g["fields"]))
snapshot = dict(years=list(years), checked="2026-12-30", groups=groups)
text = json.dumps(snapshot, ensure_ascii=False, allow_nan=False, separators=(",",":"))
Path("data/regional.js").write_text("window.regional="+text.replace('{"id":','\n{"id":')+";\n",encoding="utf8")
