// Birthplaces for 真太阳时: longitude (°E positive) and the standard UTC offset (no summer time).
// Each row: [中文名, English name, country code, longitude, UTC offset, pinyin (syllables), extra search words, note key].
// The note key overrides the country's note; '-' means no note. The offset is today's standard time:
// where it was different at birth, the note says so and the form lets you change it.
// Pure data and search, no DOM, so the unit tests can import it.
import { L } from '../core/i18n.js';

export const COUNTRIES = {
  MY: ['马来西亚', 'Malaysia', 'my'], SG: ['新加坡', 'Singapore', 'my'], BN: ['文莱', 'Brunei'],
  CN: ['中国', 'China', 'cn'], HK: ['中国香港', 'Hong Kong', 'hk'], MO: ['中国澳门', 'Macau', 'mo'], TW: ['中国台湾', 'Taiwan', 'tw'],
  TH: ['泰国', 'Thailand'], ID: ['印度尼西亚', 'Indonesia'], VN: ['越南', 'Vietnam'], KH: ['柬埔寨', 'Cambodia'], LA: ['老挝', 'Laos'],
  MM: ['缅甸', 'Myanmar'], PH: ['菲律宾', 'Philippines'], JP: ['日本', 'Japan', 'dst'], KR: ['韩国', 'South Korea', 'dst'],
  KP: ['朝鲜', 'North Korea'], MN: ['蒙古', 'Mongolia', 'dst'], IN: ['印度', 'India'], PK: ['巴基斯坦', 'Pakistan', 'dst'],
  BD: ['孟加拉国', 'Bangladesh'], LK: ['斯里兰卡', 'Sri Lanka'], NP: ['尼泊尔', 'Nepal', 'np'], MV: ['马尔代夫', 'Maldives'],
  AF: ['阿富汗', 'Afghanistan'], KW: ['科威特', 'Kuwait'], QA: ['卡塔尔', 'Qatar'], AE: ['阿联酋', 'UAE'], BH: ['巴林', 'Bahrain'],
  OM: ['阿曼', 'Oman'], SA: ['沙特阿拉伯', 'Saudi Arabia'], YE: ['也门', 'Yemen'], IR: ['伊朗', 'Iran', 'dst'], IQ: ['伊拉克', 'Iraq', 'dst'],
  JO: ['约旦', 'Jordan', 'jo'], LB: ['黎巴嫩', 'Lebanon', 'dst'], IL: ['以色列', 'Israel', 'dst'], TR: ['土耳其', 'Turkey', 'tr'],
  EG: ['埃及', 'Egypt', 'dst'], ZA: ['南非', 'South Africa'], KE: ['肯尼亚', 'Kenya'], NG: ['尼日利亚', 'Nigeria'],
  MA: ['摩洛哥', 'Morocco', 'ma'], ET: ['埃塞俄比亚', 'Ethiopia'], MU: ['毛里求斯', 'Mauritius'], TZ: ['坦桑尼亚', 'Tanzania'], GH: ['加纳', 'Ghana'],
  GB: ['英国', 'United Kingdom uk england', 'dst'], IE: ['爱尔兰', 'Ireland', 'dst'], FR: ['法国', 'France', 'dst'], DE: ['德国', 'Germany', 'dst'],
  NL: ['荷兰', 'Netherlands', 'dst'], BE: ['比利时', 'Belgium', 'dst'], CH: ['瑞士', 'Switzerland', 'dst'], AT: ['奥地利', 'Austria', 'dst'],
  IT: ['意大利', 'Italy', 'dst'], ES: ['西班牙', 'Spain', 'dst'], PT: ['葡萄牙', 'Portugal', 'dst'], DK: ['丹麦', 'Denmark', 'dst'],
  SE: ['瑞典', 'Sweden', 'dst'], NO: ['挪威', 'Norway', 'dst'], FI: ['芬兰', 'Finland', 'dst'], PL: ['波兰', 'Poland', 'dst'],
  CZ: ['捷克', 'Czechia', 'dst'], HU: ['匈牙利', 'Hungary', 'dst'], GR: ['希腊', 'Greece', 'dst'], RU: ['俄罗斯', 'Russia', 'ru'],
  UA: ['乌克兰', 'Ukraine', 'dst'], US: ['美国', 'United States usa america', 'dst'], CA: ['加拿大', 'Canada', 'dst'], MX: ['墨西哥', 'Mexico', 'mx'],
  BR: ['巴西', 'Brazil', 'dst'], AR: ['阿根廷', 'Argentina', 'dst'], PE: ['秘鲁', 'Peru'], CL: ['智利', 'Chile', 'dst'], CO: ['哥伦比亚', 'Colombia'],
  CU: ['古巴', 'Cuba', 'dst'], PA: ['巴拿马', 'Panama'], AU: ['澳大利亚', 'Australia', 'dst'], NZ: ['新西兰', 'New Zealand', 'dst'], FJ: ['斐济', 'Fiji', 'dst'],
};

export const NOTES_EN = {
  dst: 'Some years had summer time here. If the birth was in summer, check whether summer time was in effect that day and tick "Summer time" if so.',
  my: 'Peninsular Malaysia and Singapore used UTC+7.5 before 1982 (1945–1981), and UTC+9 in 1942–1945. Change the time zone for births then.',
  cn: 'Mainland China had summer time in 1986–1991 (roughly mid-April to mid-September). Tick "Summer time" for births in that period.',
  xj: 'Xinjiang officially uses Beijing time (UTC+8), but local Xinjiang time (UTC+6) is also common. Use the zone the birth time was recorded in.',
  hk: 'Hong Kong had summer time in most years from 1941 to 1979. For a summer birth, check the year and tick "Summer time" if it applied.',
  mo: 'Macau had summer time in most years from 1942 to 1979. For a summer birth, check the year and tick "Summer time" if it applied.',
  tw: 'Taiwan had summer time in some years from 1945 to 1979. For a summer birth, check the year and tick "Summer time" if it applied.',
  jkt: 'Jakarta was not on UTC+7 before 1964 (mostly UTC+7.5). For earlier births, check the time zone for that year.',
  np: 'Nepal used UTC+5.5 before 1986.',
  jo: 'Jordan has used UTC+3 all year since October 2022; before that it was UTC+2 with summer time.',
  tr: 'Turkey has used UTC+3 all year since September 2016; before that it was UTC+2 with summer time.',
  ma: 'Morocco moved to UTC+1 in October 2018 (UTC+0 during Ramadan); before that it was UTC+0, with UTC+1 in some summers.',
  mx: 'Mexico had summer time from 1996 to 2022; it was abolished at the end of 2022.',
  ru: 'Russia was one hour ahead of today all year in 2011–2014 (Moscow UTC+4), and had summer time before 2011.',
};

export const NOTES = {
  dst: '当地有些年份夏季实行夏令时。夏天出生的话，请核对出生那天是否在夏令时期间，是就勾选"夏令时"。',
  my: '马来西亚半岛和新加坡 1982 年以前（1945–1981 年）用 UTC+7.5，1942–1945 年用 UTC+9。这段时间出生请把时区改过来。',
  cn: '中国大陆 1986–1991 年夏季实行夏令时（大约 4 月中到 9 月中）。这段时间出生请勾选"夏令时"。',
  xj: '新疆官方用北京时间（UTC+8），当地也常用新疆时间（UTC+6）。出生时间按哪一种记的，时区就填哪一种。',
  hk: '香港 1941–1979 年间多数年份夏季实行夏令时。夏天出生请按出生年份核对，是就勾选"夏令时"。',
  mo: '澳门 1942–1979 年间多数年份夏季实行夏令时。夏天出生请按出生年份核对，是就勾选"夏令时"。',
  tw: '台湾 1945–1979 年间有些年份夏季实行夏令时。夏天出生请按出生年份核对，是就勾选"夏令时"。',
  jkt: '雅加达 1964 年以前不是 UTC+7（多为 UTC+7.5）。那以前出生请按出生年份核对时区。',
  np: '尼泊尔 1986 年以前用 UTC+5.5。',
  jo: '约旦 2022 年 10 月起全年用 UTC+3；以前是 UTC+2，夏季另有夏令时。',
  tr: '土耳其 2016 年 9 月起全年用 UTC+3；以前是 UTC+2，夏季另有夏令时。',
  ma: '摩洛哥 2018 年 10 月起改为 UTC+1（斋月期间 UTC+0）；以前是 UTC+0，有些年份夏季 +1。',
  mx: '墨西哥 1996–2022 年夏季实行夏令时，2022 年底起取消。',
  ru: '俄罗斯 2011–2014 年全年比现在快 1 小时（莫斯科是 UTC+4）；2011 年以前夏季另有夏令时。',
};

export const CITIES = [
  // 马来西亚、新加坡、文莱
  ['吉隆坡', 'Kuala Lumpur', 'MY', 101.69, 8, 'ji long po', 'kl'],
  ['槟城', 'Penang', 'MY', 100.33, 8, 'bin cheng', 'george town 乔治市 槟榔屿 pinang'],
  ['怡保', 'Ipoh', 'MY', 101.08, 8, 'yi bao'],
  ['新山', 'Johor Bahru', 'MY', 103.76, 8, 'xin shan', 'jb johor 柔佛'],
  ['马六甲', 'Melaka', 'MY', 102.25, 8, 'ma liu jia', 'malacca'],
  ['芙蓉', 'Seremban', 'MY', 101.94, 8, 'fu rong', '森美兰 negeri sembilan'],
  ['巴生', 'Klang', 'MY', 101.45, 8, 'ba sheng', '雪兰莪 selangor'],
  ['八打灵再也', 'Petaling Jaya', 'MY', 101.61, 8, 'ba da ling zai ye', 'pj 雪兰莪 selangor'],
  ['莎阿南', 'Shah Alam', 'MY', 101.52, 8, 'sha a nan', '雪兰莪 selangor'],
  ['太平', 'Taiping', 'MY', 100.73, 8, 'tai ping', '霹雳 perak'],
  ['安顺', 'Teluk Intan', 'MY', 101.02, 8, 'an shun', '霹雳 perak'],
  ['金宝', 'Kampar', 'MY', 101.15, 8, 'jin bao', '霹雳 perak'],
  ['关丹', 'Kuantan', 'MY', 103.33, 8, 'guan dan', '彭亨 pahang'],
  ['瓜拉登嘉楼', 'Kuala Terengganu', 'MY', 103.14, 8, 'gua la deng jia lou', '登嘉楼 terengganu'],
  ['哥打巴鲁', 'Kota Bharu', 'MY', 102.24, 8, 'ge da ba lu', '吉兰丹 kelantan'],
  ['亚罗士打', 'Alor Setar', 'MY', 100.37, 8, 'ya luo shi da', '吉打 kedah'],
  ['双溪大年', 'Sungai Petani', 'MY', 100.49, 8, 'shuang xi da nian', '吉打 kedah'],
  ['麻坡', 'Muar', 'MY', 102.57, 8, 'ma po', '柔佛 johor'],
  ['峇株巴辖', 'Batu Pahat', 'MY', 102.93, 8, 'ba zhu ba xia', '柔佛 johor'],
  ['居銮', 'Kluang', 'MY', 103.33, 8, 'ju luan', '柔佛 johor'],
  ['古晋', 'Kuching', 'MY', 110.35, 8, 'gu jin', '砂拉越 sarawak', '-'],
  ['诗巫', 'Sibu', 'MY', 111.82, 8, 'shi wu', '砂拉越 sarawak', '-'],
  ['美里', 'Miri', 'MY', 113.99, 8, 'mei li', '砂拉越 sarawak', '-'],
  ['民都鲁', 'Bintulu', 'MY', 113.04, 8, 'min du lu', '砂拉越 sarawak', '-'],
  ['亚庇', 'Kota Kinabalu', 'MY', 116.07, 8, 'ya bi', 'kk 沙巴 sabah', '-'],
  ['山打根', 'Sandakan', 'MY', 118.07, 8, 'shan da gen', '沙巴 sabah', '-'],
  ['斗湖', 'Tawau', 'MY', 117.89, 8, 'dou hu', '沙巴 sabah', '-'],
  ['新加坡', 'Singapore', 'SG', 103.82, 8, 'xin jia po', 'sg 星洲 狮城'],
  ['斯里巴加湾', 'Bandar Seri Begawan', 'BN', 114.94, 8, 'si li ba jia wan', '汶莱 brunei'],
  // 港澳台
  ['香港', 'Hong Kong', 'HK', 114.17, 8, 'xiang gang', 'hk hongkong 九龙 kowloon 新界 港岛 heung kong'],
  ['澳门', 'Macau', 'MO', 113.54, 8, 'ao men', 'macao'],
  ['台北', 'Taipei', 'TW', 121.56, 8, 'tai bei', 'taibei'],
  ['新北', 'New Taipei', 'TW', 121.47, 8, 'xin bei', '板桥 banqiao'],
  ['桃园', 'Taoyuan', 'TW', 121.3, 8, 'tao yuan'],
  ['新竹', 'Hsinchu', 'TW', 120.97, 8, 'xin zhu', 'xinzhu'],
  ['台中', 'Taichung', 'TW', 120.68, 8, 'tai zhong', 'taizhong'],
  ['台南', 'Tainan', 'TW', 120.21, 8, 'tai nan'],
  ['高雄', 'Kaohsiung', 'TW', 120.31, 8, 'gao xiong', 'gaoxiong'],
  ['基隆', 'Keelung', 'TW', 121.74, 8, 'ji long', 'jilong'],
  ['花莲', 'Hualien', 'TW', 121.6, 8, 'hua lian'],
  // 中国大陆
  ['北京', 'Beijing', 'CN', 116.41, 8, 'bei jing', 'peking'],
  ['上海', 'Shanghai', 'CN', 121.47, 8, 'shang hai'],
  ['广州', 'Guangzhou', 'CN', 113.26, 8, 'guang zhou', 'canton 广东 guangdong'],
  ['深圳', 'Shenzhen', 'CN', 114.06, 8, 'shen zhen', '广东 guangdong'],
  ['天津', 'Tianjin', 'CN', 117.2, 8, 'tian jin'],
  ['重庆', 'Chongqing', 'CN', 106.55, 8, 'chong qing', 'chungking'],
  ['杭州', 'Hangzhou', 'CN', 120.15, 8, 'hang zhou', '浙江 zhejiang'],
  ['南京', 'Nanjing', 'CN', 118.8, 8, 'nan jing', '江苏 jiangsu'],
  ['苏州', 'Suzhou', 'CN', 120.62, 8, 'su zhou', '江苏 jiangsu'],
  ['无锡', 'Wuxi', 'CN', 120.31, 8, 'wu xi', '江苏 jiangsu'],
  ['常州', 'Changzhou', 'CN', 119.97, 8, 'chang zhou', '江苏 jiangsu'],
  ['南通', 'Nantong', 'CN', 120.89, 8, 'nan tong', '江苏 jiangsu'],
  ['扬州', 'Yangzhou', 'CN', 119.41, 8, 'yang zhou', '江苏 jiangsu'],
  ['徐州', 'Xuzhou', 'CN', 117.28, 8, 'xu zhou', '江苏 jiangsu'],
  ['宁波', 'Ningbo', 'CN', 121.55, 8, 'ning bo', '浙江 zhejiang'],
  ['温州', 'Wenzhou', 'CN', 120.7, 8, 'wen zhou', '浙江 zhejiang'],
  ['绍兴', 'Shaoxing', 'CN', 120.58, 8, 'shao xing', '浙江 zhejiang'],
  ['嘉兴', 'Jiaxing', 'CN', 120.76, 8, 'jia xing', '浙江 zhejiang'],
  ['金华', 'Jinhua', 'CN', 119.65, 8, 'jin hua', '浙江 zhejiang'],
  ['台州', 'Taizhou', 'CN', 121.42, 8, 'tai zhou', '浙江 zhejiang'],
  ['合肥', 'Hefei', 'CN', 117.23, 8, 'he fei', '安徽 anhui'],
  ['福州', 'Fuzhou', 'CN', 119.3, 8, 'fu zhou', '福建 fujian'],
  ['厦门', 'Xiamen', 'CN', 118.09, 8, 'xia men', 'amoy 福建 fujian'],
  ['泉州', 'Quanzhou', 'CN', 118.68, 8, 'quan zhou', '福建 fujian'],
  ['漳州', 'Zhangzhou', 'CN', 117.65, 8, 'zhang zhou', '福建 fujian'],
  ['南昌', 'Nanchang', 'CN', 115.86, 8, 'nan chang', '江西 jiangxi'],
  ['济南', 'Jinan', 'CN', 117.12, 8, 'ji nan', '山东 shandong'],
  ['青岛', 'Qingdao', 'CN', 120.38, 8, 'qing dao', '山东 shandong tsingtao'],
  ['烟台', 'Yantai', 'CN', 121.45, 8, 'yan tai', '山东 shandong'],
  ['郑州', 'Zhengzhou', 'CN', 113.62, 8, 'zheng zhou', '河南 henan'],
  ['洛阳', 'Luoyang', 'CN', 112.45, 8, 'luo yang', '河南 henan'],
  ['武汉', 'Wuhan', 'CN', 114.3, 8, 'wu han', '湖北 hubei'],
  ['长沙', 'Changsha', 'CN', 112.94, 8, 'chang sha', '湖南 hunan'],
  ['佛山', 'Foshan', 'CN', 113.12, 8, 'fo shan', '广东 guangdong'],
  ['东莞', 'Dongguan', 'CN', 113.75, 8, 'dong guan', '广东 guangdong'],
  ['珠海', 'Zhuhai', 'CN', 113.58, 8, 'zhu hai', '广东 guangdong'],
  ['中山', 'Zhongshan', 'CN', 113.39, 8, 'zhong shan', '广东 guangdong'],
  ['江门', 'Jiangmen', 'CN', 113.08, 8, 'jiang men', '广东 guangdong 台山 新会'],
  ['惠州', 'Huizhou', 'CN', 114.42, 8, 'hui zhou', '广东 guangdong'],
  ['汕头', 'Shantou', 'CN', 116.68, 8, 'shan tou', '广东 guangdong swatow'],
  ['潮州', 'Chaozhou', 'CN', 116.62, 8, 'chao zhou', '广东 guangdong teochew'],
  ['揭阳', 'Jieyang', 'CN', 116.37, 8, 'jie yang', '广东 guangdong'],
  ['梅州', 'Meizhou', 'CN', 116.12, 8, 'mei zhou', '广东 guangdong 梅县'],
  ['湛江', 'Zhanjiang', 'CN', 110.36, 8, 'zhan jiang', '广东 guangdong'],
  ['南宁', 'Nanning', 'CN', 108.37, 8, 'nan ning', '广西 guangxi'],
  ['桂林', 'Guilin', 'CN', 110.29, 8, 'gui lin', '广西 guangxi'],
  ['海口', 'Haikou', 'CN', 110.33, 8, 'hai kou', '海南 hainan'],
  ['三亚', 'Sanya', 'CN', 109.51, 8, 'san ya', '海南 hainan'],
  ['成都', 'Chengdu', 'CN', 104.07, 8, 'cheng du', '四川 sichuan'],
  ['贵阳', 'Guiyang', 'CN', 106.63, 8, 'gui yang', '贵州 guizhou'],
  ['昆明', 'Kunming', 'CN', 102.83, 8, 'kun ming', '云南 yunnan'],
  ['拉萨', 'Lhasa', 'CN', 91.13, 8, 'la sa', '西藏 xizang tibet'],
  ['西安', "Xi'an", 'CN', 108.94, 8, 'xi an', '陕西 shaanxi'],
  ['兰州', 'Lanzhou', 'CN', 103.83, 8, 'lan zhou', '甘肃 gansu'],
  ['西宁', 'Xining', 'CN', 101.78, 8, 'xi ning', '青海 qinghai'],
  ['银川', 'Yinchuan', 'CN', 106.23, 8, 'yin chuan', '宁夏 ningxia'],
  ['乌鲁木齐', 'Urumqi', 'CN', 87.62, 8, 'wu lu mu qi', '新疆 xinjiang', 'xj'],
  ['喀什', 'Kashgar', 'CN', 75.99, 8, 'ka shi', '新疆 xinjiang kashi', 'xj'],
  ['太原', 'Taiyuan', 'CN', 112.55, 8, 'tai yuan', '山西 shanxi'],
  ['石家庄', 'Shijiazhuang', 'CN', 114.51, 8, 'shi jia zhuang', '河北 hebei'],
  ['呼和浩特', 'Hohhot', 'CN', 111.75, 8, 'hu he hao te', '内蒙古 neimenggu inner mongolia'],
  ['沈阳', 'Shenyang', 'CN', 123.43, 8, 'shen yang', '辽宁 liaoning'],
  ['大连', 'Dalian', 'CN', 121.61, 8, 'da lian', '辽宁 liaoning'],
  ['长春', 'Changchun', 'CN', 125.32, 8, 'chang chun', '吉林 jilin'],
  ['哈尔滨', 'Harbin', 'CN', 126.53, 8, 'ha er bin', '黑龙江 heilongjiang'],
  // 东南亚
  ['曼谷', 'Bangkok', 'TH', 100.5, 7, 'man gu', 'krung thep'],
  ['清迈', 'Chiang Mai', 'TH', 98.99, 7, 'qing mai'],
  ['普吉', 'Phuket', 'TH', 98.39, 7, 'pu ji', '布吉'],
  ['合艾', 'Hat Yai', 'TH', 100.47, 7, 'he ai'],
  ['雅加达', 'Jakarta', 'ID', 106.85, 7, 'ya jia da', '椰城', 'jkt'],
  ['泗水', 'Surabaya', 'ID', 112.75, 7, 'si shui'],
  ['万隆', 'Bandung', 'ID', 107.61, 7, 'wan long'],
  ['棉兰', 'Medan', 'ID', 98.67, 7, 'mian lan'],
  ['坤甸', 'Pontianak', 'ID', 109.33, 7, 'kun dian'],
  ['巴淡岛', 'Batam', 'ID', 104.03, 7, 'ba dan dao'],
  ['巴厘岛', 'Bali', 'ID', 115.22, 8, 'ba li dao', '登巴萨 denpasar'],
  ['望加锡', 'Makassar', 'ID', 119.43, 8, 'wang jia xi'],
  ['胡志明市', 'Ho Chi Minh City', 'VN', 106.63, 7, 'hu zhi ming shi', 'saigon 西贡 hcmc'],
  ['河内', 'Hanoi', 'VN', 105.85, 7, 'he nei'],
  ['岘港', 'Da Nang', 'VN', 108.22, 7, 'xian gang', 'danang'],
  ['金边', 'Phnom Penh', 'KH', 104.92, 7, 'jin bian'],
  ['万象', 'Vientiane', 'LA', 102.63, 7, 'wan xiang'],
  ['仰光', 'Yangon', 'MM', 96.16, 6.5, 'yang guang', 'rangoon'],
  ['曼德勒', 'Mandalay', 'MM', 96.08, 6.5, 'man de le', '瓦城'],
  ['马尼拉', 'Manila', 'PH', 120.98, 8, 'ma ni la'],
  ['宿务', 'Cebu', 'PH', 123.89, 8, 'su wu'],
  ['达沃', 'Davao', 'PH', 125.61, 8, 'da wo'],
  // 东亚
  ['东京', 'Tokyo', 'JP', 139.69, 9, 'dong jing'],
  ['横滨', 'Yokohama', 'JP', 139.64, 9, 'heng bin'],
  ['大阪', 'Osaka', 'JP', 135.5, 9, 'da ban'],
  ['京都', 'Kyoto', 'JP', 135.77, 9, 'jing du'],
  ['名古屋', 'Nagoya', 'JP', 136.91, 9, 'ming gu wu'],
  ['福冈', 'Fukuoka', 'JP', 130.4, 9, 'fu gang'],
  ['札幌', 'Sapporo', 'JP', 141.35, 9, 'zha huang'],
  ['那霸', 'Naha', 'JP', 127.68, 9, 'na ba', '冲绳 okinawa'],
  ['首尔', 'Seoul', 'KR', 126.98, 9, 'shou er', '汉城'],
  ['釜山', 'Busan', 'KR', 129.08, 9, 'fu shan', 'pusan'],
  ['仁川', 'Incheon', 'KR', 126.71, 9, 'ren chuan'],
  ['平壤', 'Pyongyang', 'KP', 125.76, 9, 'ping rang'],
  ['乌兰巴托', 'Ulaanbaatar', 'MN', 106.91, 8, 'wu lan ba tuo', 'ulan bator'],
  // 南亚
  ['新德里', 'New Delhi', 'IN', 77.21, 5.5, 'xin de li', 'delhi 德里'],
  ['孟买', 'Mumbai', 'IN', 72.88, 5.5, 'meng mai', 'bombay'],
  ['班加罗尔', 'Bengaluru', 'IN', 77.59, 5.5, 'ban jia luo er', 'bangalore'],
  ['金奈', 'Chennai', 'IN', 80.27, 5.5, 'jin nai', 'madras'],
  ['加尔各答', 'Kolkata', 'IN', 88.36, 5.5, 'jia er ge da', 'calcutta'],
  ['海得拉巴', 'Hyderabad', 'IN', 78.49, 5.5, 'hai de la ba'],
  ['卡拉奇', 'Karachi', 'PK', 67.01, 5, 'ka la qi'],
  ['拉合尔', 'Lahore', 'PK', 74.35, 5, 'la he er'],
  ['伊斯兰堡', 'Islamabad', 'PK', 73.05, 5, 'yi si lan bao'],
  ['达卡', 'Dhaka', 'BD', 90.41, 6, 'da ka'],
  ['科伦坡', 'Colombo', 'LK', 79.86, 5.5, 'ke lun po'],
  ['加德满都', 'Kathmandu', 'NP', 85.32, 5.75, 'jia de man du'],
  ['马累', 'Male', 'MV', 73.51, 5, 'ma lei'],
  ['喀布尔', 'Kabul', 'AF', 69.21, 4.5, 'ka bu er'],
  // 中东
  ['科威特城', 'Kuwait City', 'KW', 47.98, 3, 'ke wei te cheng'],
  ['多哈', 'Doha', 'QA', 51.53, 3, 'duo ha'],
  ['迪拜', 'Dubai', 'AE', 55.27, 4, 'di bai'],
  ['阿布扎比', 'Abu Dhabi', 'AE', 54.37, 4, 'a bu zha bi'],
  ['沙迦', 'Sharjah', 'AE', 55.41, 4, 'sha jia'],
  ['麦纳麦', 'Manama', 'BH', 50.59, 3, 'mai na mai'],
  ['马斯喀特', 'Muscat', 'OM', 58.41, 4, 'ma si ka te'],
  ['利雅得', 'Riyadh', 'SA', 46.68, 3, 'li ya de'],
  ['吉达', 'Jeddah', 'SA', 39.19, 3, 'ji da'],
  ['达曼', 'Dammam', 'SA', 50.1, 3, 'da man'],
  ['麦加', 'Mecca', 'SA', 39.83, 3, 'mai jia', 'makkah'],
  ['萨那', "Sana'a", 'YE', 44.21, 3, 'sa na', 'sanaa'],
  ['德黑兰', 'Tehran', 'IR', 51.39, 3.5, 'de hei lan'],
  ['巴格达', 'Baghdad', 'IQ', 44.36, 3, 'ba ge da'],
  ['安曼', 'Amman', 'JO', 35.93, 2, 'an man'],
  ['贝鲁特', 'Beirut', 'LB', 35.5, 2, 'bei lu te'],
  ['耶路撒冷', 'Jerusalem', 'IL', 35.22, 2, 'ye lu sa leng'],
  ['特拉维夫', 'Tel Aviv', 'IL', 34.78, 2, 'te la wei fu'],
  ['伊斯坦布尔', 'Istanbul', 'TR', 28.98, 3, 'yi si tan bu er'],
  ['安卡拉', 'Ankara', 'TR', 32.85, 3, 'an ka la'],
  ['开罗', 'Cairo', 'EG', 31.24, 2, 'kai luo'],
  // 非洲
  ['约翰内斯堡', 'Johannesburg', 'ZA', 28.05, 2, 'yue han nei si bao', '约堡'],
  ['开普敦', 'Cape Town', 'ZA', 18.42, 2, 'kai pu dun'],
  ['内罗毕', 'Nairobi', 'KE', 36.82, 3, 'nei luo bi'],
  ['拉各斯', 'Lagos', 'NG', 3.38, 1, 'la ge si'],
  ['卡萨布兰卡', 'Casablanca', 'MA', -7.59, 0, 'ka sa bu lan ka'],
  ['亚的斯亚贝巴', 'Addis Ababa', 'ET', 38.75, 3, 'ya de si ya bei ba'],
  ['路易港', 'Port Louis', 'MU', 57.5, 4, 'lu yi gang'],
  ['达累斯萨拉姆', 'Dar es Salaam', 'TZ', 39.28, 3, 'da lei si sa la mu'],
  ['阿克拉', 'Accra', 'GH', -0.19, 0, 'a ke la'],
  // 欧洲
  ['伦敦', 'London', 'GB', -0.13, 0, 'lun dun'],
  ['曼彻斯特', 'Manchester', 'GB', -2.24, 0, 'man che si te'],
  ['伯明翰', 'Birmingham', 'GB', -1.9, 0, 'bo ming han'],
  ['爱丁堡', 'Edinburgh', 'GB', -3.19, 0, 'ai ding bao'],
  ['都柏林', 'Dublin', 'IE', -6.26, 0, 'du bo lin'],
  ['巴黎', 'Paris', 'FR', 2.35, 1, 'ba li'],
  ['里昂', 'Lyon', 'FR', 4.84, 1, 'li ang'],
  ['马赛', 'Marseille', 'FR', 5.37, 1, 'ma sai'],
  ['柏林', 'Berlin', 'DE', 13.4, 1, 'bo lin'],
  ['法兰克福', 'Frankfurt', 'DE', 8.68, 1, 'fa lan ke fu'],
  ['慕尼黑', 'Munich', 'DE', 11.58, 1, 'mu ni hei', 'munchen'],
  ['汉堡', 'Hamburg', 'DE', 9.99, 1, 'han bao'],
  ['阿姆斯特丹', 'Amsterdam', 'NL', 4.9, 1, 'a mu si te dan'],
  ['鹿特丹', 'Rotterdam', 'NL', 4.48, 1, 'lu te dan'],
  ['布鲁塞尔', 'Brussels', 'BE', 4.35, 1, 'bu lu sai er'],
  ['苏黎世', 'Zurich', 'CH', 8.54, 1, 'su li shi'],
  ['日内瓦', 'Geneva', 'CH', 6.14, 1, 'ri nei wa'],
  ['维也纳', 'Vienna', 'AT', 16.37, 1, 'wei ye na', 'wien'],
  ['罗马', 'Rome', 'IT', 12.5, 1, 'luo ma', 'roma'],
  ['米兰', 'Milan', 'IT', 9.19, 1, 'mi lan', 'milano'],
  ['马德里', 'Madrid', 'ES', -3.7, 1, 'ma de li'],
  ['巴塞罗那', 'Barcelona', 'ES', 2.17, 1, 'ba sai luo na'],
  ['里斯本', 'Lisbon', 'PT', -9.14, 0, 'li si ben', 'lisboa'],
  ['哥本哈根', 'Copenhagen', 'DK', 12.57, 1, 'ge ben ha gen'],
  ['斯德哥尔摩', 'Stockholm', 'SE', 18.07, 1, 'si de ge er mo'],
  ['奥斯陆', 'Oslo', 'NO', 10.75, 1, 'ao si lu'],
  ['赫尔辛基', 'Helsinki', 'FI', 24.94, 2, 'he er xin ji'],
  ['华沙', 'Warsaw', 'PL', 21.01, 1, 'hua sha'],
  ['布拉格', 'Prague', 'CZ', 14.42, 1, 'bu la ge', 'praha'],
  ['布达佩斯', 'Budapest', 'HU', 19.04, 1, 'bu da pei si'],
  ['雅典', 'Athens', 'GR', 23.73, 2, 'ya dian'],
  ['莫斯科', 'Moscow', 'RU', 37.62, 3, 'mo si ke'],
  ['圣彼得堡', 'Saint Petersburg', 'RU', 30.32, 3, 'sheng bi de bao', 'st petersburg 列宁格勒 leningrad'],
  ['海参崴', 'Vladivostok', 'RU', 131.89, 10, 'hai shen wai', '符拉迪沃斯托克'],
  ['基辅', 'Kyiv', 'UA', 30.52, 2, 'ji fu', 'kiev'],
  // 美洲
  ['纽约', 'New York', 'US', -74.01, -5, 'niu yue', 'nyc'],
  ['波士顿', 'Boston', 'US', -71.06, -5, 'bo shi dun'],
  ['华盛顿', 'Washington DC', 'US', -77.04, -5, 'hua sheng dun', 'dc'],
  ['费城', 'Philadelphia', 'US', -75.17, -5, 'fei cheng'],
  ['迈阿密', 'Miami', 'US', -80.19, -5, 'mai a mi'],
  ['亚特兰大', 'Atlanta', 'US', -84.39, -5, 'ya te lan da'],
  ['芝加哥', 'Chicago', 'US', -87.63, -6, 'zhi jia ge'],
  ['休斯顿', 'Houston', 'US', -95.37, -6, 'xiu si dun'],
  ['达拉斯', 'Dallas', 'US', -96.8, -6, 'da la si'],
  ['丹佛', 'Denver', 'US', -104.99, -7, 'dan fo'],
  ['凤凰城', 'Phoenix', 'US', -112.07, -7, 'feng huang cheng', 'arizona 亚利桑那', '-'],
  ['拉斯维加斯', 'Las Vegas', 'US', -115.14, -8, 'la si wei jia si'],
  ['洛杉矶', 'Los Angeles', 'US', -118.24, -8, 'luo shan ji', 'la'],
  ['圣迭戈', 'San Diego', 'US', -117.16, -8, 'sheng die ge', '圣地亚哥'],
  ['旧金山', 'San Francisco', 'US', -122.42, -8, 'jiu jin shan', 'sf 三藩市'],
  ['圣何塞', 'San Jose', 'US', -121.89, -8, 'sheng he sai', '硅谷'],
  ['西雅图', 'Seattle', 'US', -122.33, -8, 'xi ya tu'],
  ['安克雷奇', 'Anchorage', 'US', -149.9, -9, 'an ke lei qi', 'alaska 阿拉斯加'],
  ['檀香山', 'Honolulu', 'US', -157.86, -10, 'tan xiang shan', '火奴鲁鲁 hawaii 夏威夷', '-'],
  ['多伦多', 'Toronto', 'CA', -79.38, -5, 'duo lun duo'],
  ['蒙特利尔', 'Montreal', 'CA', -73.57, -5, 'meng te li er', '满地可'],
  ['渥太华', 'Ottawa', 'CA', -75.7, -5, 'wo tai hua'],
  ['温哥华', 'Vancouver', 'CA', -123.12, -8, 'wen ge hua'],
  ['卡尔加里', 'Calgary', 'CA', -114.07, -7, 'ka er jia li'],
  ['埃德蒙顿', 'Edmonton', 'CA', -113.49, -7, 'ai de meng dun'],
  ['墨西哥城', 'Mexico City', 'MX', -99.13, -6, 'mo xi ge cheng'],
  ['哈瓦那', 'Havana', 'CU', -82.37, -5, 'ha wa na'],
  ['巴拿马城', 'Panama City', 'PA', -79.52, -5, 'ba na ma cheng'],
  ['波哥大', 'Bogota', 'CO', -74.07, -5, 'bo ge da'],
  ['利马', 'Lima', 'PE', -77.04, -5, 'li ma'],
  ['圣保罗', 'Sao Paulo', 'BR', -46.63, -3, 'sheng bao luo'],
  ['里约热内卢', 'Rio de Janeiro', 'BR', -43.17, -3, 'li yue re nei lu', 'rio'],
  ['布宜诺斯艾利斯', 'Buenos Aires', 'AR', -58.38, -3, 'bu yi nuo si ai li si'],
  ['圣地亚哥', 'Santiago', 'CL', -70.67, -4, 'sheng di ya ge'],
  // 大洋洲
  ['悉尼', 'Sydney', 'AU', 151.21, 10, 'xi ni', '雪梨'],
  ['墨尔本', 'Melbourne', 'AU', 144.96, 10, 'mo er ben'],
  ['布里斯班', 'Brisbane', 'AU', 153.03, 10, 'bu li si ban'],
  ['黄金海岸', 'Gold Coast', 'AU', 153.43, 10, 'huang jin hai an'],
  ['堪培拉', 'Canberra', 'AU', 149.13, 10, 'kan pei la'],
  ['阿德莱德', 'Adelaide', 'AU', 138.6, 9.5, 'a de lai de'],
  ['珀斯', 'Perth', 'AU', 115.86, 8, 'po si'],
  ['霍巴特', 'Hobart', 'AU', 147.33, 10, 'huo ba te'],
  ['达尔文', 'Darwin', 'AU', 130.84, 9.5, 'da er wen', '', '-'],
  ['奥克兰', 'Auckland', 'NZ', 174.76, 12, 'ao ke lan'],
  ['惠灵顿', 'Wellington', 'NZ', 174.78, 12, 'hui ling dun'],
  ['基督城', 'Christchurch', 'NZ', 172.64, 12, 'ji du cheng'],
  ['苏瓦', 'Suva', 'FJ', 178.44, 12, 'su wa'],
];

// Shown when the box is empty: the places people pick most.
const POPULAR = ['吉隆坡', '新加坡', '香港', '槟城', '新山', '北京', '上海', '广州', '台北', '澳门'];

// Traditional characters that appear in these names, so 澳門 / 臺北 / 廣州 also match.
const T2S = Object.fromEntries([...'臺灣廣東門馬亞詩檳晉蘭倫約爾華頓漢長慶島陽貴寧蘇錫溫廈莊黃興寶雲龍鳳濟開豐鄭烏魯薩濱遼瀋連銀頭揚紹蓮園關樂鑾轄樓紐盧羅維納達費邁聖萬麗奧舊麥臘諾國遜傑壩卻車義內澤靈墾韓滬']
  .map((t, i) => [t, '台湾广东门马亚诗槟晋兰伦约尔华顿汉长庆岛阳贵宁苏锡温厦庄黄兴宝云龙凤济开丰郑乌鲁萨滨辽沈连银头扬绍莲园关乐銮辖楼纽卢罗维纳达费迈圣万丽奥旧麦腊诺国逊杰坝却车义内泽灵垦韩沪'[i]]));
const toSimp = s => s.replace(/[^\x00-\x7f]/g, ch => T2S[ch] || ch);
export const norm = s => toSimp(String(s || '')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s'’`.\-·,，、()（）]/g, '');

const INDEX = CITIES.map((c, i) => {
  const [zh, en, cc, , , py = '', alias = ''] = c;
  const co = COUNTRIES[cc] || [cc, cc];
  const syl = py.split(/\s+/).filter(Boolean);
  return {
    i, zh, en: norm(en), py: syl.join(''), ini: syl.map(s => s[0]).join(''),
    alias: alias.split(/\s+/).filter(Boolean).map(norm),
    co: [norm(co[0]), ...co[1].split(/\s+/).map(norm), norm(co[1])],
  };
});

export function cityInfo(c) {
  const [zh, en, cc, lon, tz, , , noteKey] = c;
  const co = COUNTRIES[cc] || [cc, cc];
  const key = noteKey === '-' ? null : (noteKey || co[2] || null);
  const enCountry = co[1].replace(/ (uk|usa).*$/, '').replace(/ america$/, '');
  // label: what the box shows in the current language; name: the Chinese name that is stored
  return { name: zh, en, label: L(zh, en), sub: L(`${en}，${co[0]}`, `${zh}, ${enCountry}`), country: L(co[0], enCountry), lon, tz, note: key ? L(NOTES[key], NOTES_EN[key]) : '', dstMatters: key === 'dst' || ['cn', 'hk', 'mo', 'tw', 'mx', 'jo', 'tr', 'ma', 'ru'].includes(key) };
}

export const findCity = name => {
  const q = norm(name);
  if (!q) return null;
  return CITIES.find((c, i) => norm(c[0]) === q || INDEX[i].en === q) || null;
};

// Rank: exact name > name/pinyin prefix > initials > anywhere in the name > country. Ties keep the list order.
export function searchCities(query, limit = 8) {
  const q = norm(query);
  if (!q) return POPULAR.map(n => CITIES.find(c => c[0] === n)).filter(Boolean).slice(0, limit);
  const scored = [];
  for (const x of INDEX) {
    let s = 0;
    const zh = norm(x.zh);
    if (zh === q || x.en === q || x.py === q) s = 100;
    else if (x.alias.includes(q)) s = 90;
    else if (zh.startsWith(q) || x.en.startsWith(q) || x.py.startsWith(q)) s = 80;
    else if (x.alias.some(a => a.startsWith(q))) s = 70;
    else if (q.length >= 2 && x.ini === q) s = 65;
    else if (q.length >= 2 && x.ini.startsWith(q)) s = 50;
    else if (zh.includes(q) || (q.length >= 3 && x.en.includes(q))) s = 40;
    else if (x.co.some(a => a && (a === q || (q.length >= 2 && a.startsWith(q))))) s = 20;
    if (s) scored.push([s, x.i]);
  }
  scored.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  return scored.slice(0, limit).map(([, i]) => CITIES[i]);
}
