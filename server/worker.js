// Taiwan township war — multiplayer room (small-scale test).
// Server-authoritative: adjacency, damage, multipliers, anti-cheat all here.
// Frontend only sends intent. No fake online counts: counts are real sockets.
const MAP = {"counties":["台東縣","屏東縣","雲林縣","彰化縣","苗栗縣","新竹縣","嘉義縣","高雄市","宜蘭縣","連江縣","金門縣","台中市","澎湖縣","南投縣","花蓮縣","基隆市","台北市","新北市","台南市","桃園市","嘉義市","新竹市"],"towns":[["成功鎮",0,[143,180,318]],["佳冬鄉",1,[127,171,173]],["麥寮鄉",2,[73,100,101,102,166]],["綠島鄉",0,[178]],["蘭嶼鄉",0,[178]],["田中鎮",3,[6,69,75,81,345,346]],["社頭鄉",3,[5,16,68,76,81,346]],["竹田鄉",1,[8,118,120,125,126,128]],["萬丹鄉",1,[7,117,120,128,172,186]],["三灣鄉",4,[10,11,53,54,277]],["峨眉鄉",5,[9,11,37,277,360]],["南庄鄉",4,[9,10,37,39,54,55]],["太保市",6,[15,105,107,109,110,112,267]],["中埔鄉",6,[14,15,115,226,266,267]],["番路鄉",6,[13,113,115,116,266]],["水上鄉",6,[12,13,112,226,227,267]],["員林市",3,[6,62,65,67,68,76]],["小港區",7,[155,185,186,249,317]],["蘇澳鎮",8,[19,28,157]],["五結鄉",8,[18,20,21,26,27,28,29]],["宜蘭市",8,[19,21,27,274]],["壯圍鄉",8,[19,20,156,274]],["南竿鄉",9,[23,289,314]],["莒光鄉",9,[22]],["金寧鄉",10,[347,349]],["烏坵鄉",10,[347]],["羅東鎮",8,[19,28,29]],["員山鄉",8,[19,20,29,30,214,274]],["冬山鄉",8,[18,19,26,29,30,157]],["三星鄉",8,[19,26,27,28,30]],["大同鄉",8,[27,28,29,38,157,214,223,265]],["竹東鎮",5,[35,36,37,39,158,359,360]],["新埔鎮",5,[33,34,35,158,287,367]],["關西鎮",5,[32,35,36,38,265,283,367]],["湖口鄉",5,[32,158,159,287,312]],["芎林鄉",5,[31,32,33,36,158]],["橫山鄉",5,[31,33,35,38,39]],["北埔鄉",5,[10,11,31,39,360]],["尖石鄉",5,[30,33,36,39,55,223,265]],["五峰鄉",5,[11,31,36,37,38,55]],["龍井區",11,[42,43,59,222,328]],["大雅區",11,[42,218,328,329,330]],["沙鹿區",11,[40,41,43,278,328]],["梧棲區",11,[40,42,278]],["湖西鄉",12,[144,145]],["苗栗市",4,[48,49,50,52,163]],["卓蘭鎮",4,[47,51,55,216,223]],["大湖鄉",4,[46,48,49,51,54,55]],["公館鄉",4,[45,47,49,50,54]],["銅鑼鄉",4,[45,47,48,51,52,161]],["頭屋鄉",4,[45,48,53,54,163]],["三義鄉",4,[46,47,49,160,161,216,217]],["西湖鄉",4,[45,49,161,163]],["造橋鄉",4,[9,50,54,162,163,277]],["獅潭鄉",4,[9,11,47,48,50,53,55]],["泰安鄉",4,[11,38,39,46,47,54,223]],["彰化市",3,[57,60,61,62,222,323]],["和美鎮",3,[56,58,59,60,164,222]],["線西鄉",3,[57,59,164]],["伸港鄉",3,[40,57,58,222]],["秀水鄉",3,[56,57,61,65,66,164,165]],["花壇鄉",3,[56,60,62,65]],["芬園鄉",3,[16,56,61,65,76,78,320,323]],["溪湖鎮",3,[66,67,68,70,71,346]],["東石鄉",6,[104,105,110,168,169]],["大村鄉",3,[16,60,61,62,66,67]],["埔鹽鄉",3,[60,63,65,67,70,165]],["埔心鄉",3,[16,63,65,66,68]],["永靖鄉",3,[6,16,63,67,346]],["二水鄉",3,[5,75,79,81,97,98]],["二林鎮",3,[63,66,71,72,73,74,165]],["埤頭鄉",3,[63,70,74,75,345,346]],["芳苑鄉",3,[70,73,165]],["大城鄉",3,[2,70,72,74,99,100]],["竹塘鄉",3,[70,71,73,75,92,99]],["溪州鄉",3,[5,69,71,74,92,97,345]],["南投市",13,[6,16,62,78,81,83]],["埔里鎮",13,[84,85,88]],["草屯鎮",13,[62,76,83,85,320]],["竹山鎮",13,[69,80,81,82,87,89,95,98,116]],["集集鎮",13,[79,81,82,83,86]],["名間鄉",13,[5,6,69,76,79,80,83]],["鹿谷鄉",13,[79,80,86,87]],["中寮鄉",13,[76,78,80,81,85,86]],["魚池鄉",13,[77,85,86,87,88]],["國姓鄉",13,[77,78,83,84,86,88,219,223,320,363]],["水里鄉",13,[80,82,83,84,85,87]],["信義鄉",13,[79,82,84,86,88,116,205,276,364]],["仁愛鄉",13,[77,84,85,87,183,223,364]],["斗六市",2,[79,90,91,95,97,98]],["斗南鎮",2,[89,91,95,96,106]],["虎尾鎮",2,[89,90,92,93,96,97,99,100]],["西螺鎮",2,[74,75,91,97,99]],["土庫鎮",2,[91,96,100,102,103]],["北港鎮",2,[103,104,109,110,167]],["古坑鄉",2,[79,89,90,106,114,116]],["大埤鄉",2,[90,91,93,103,106,108]],["莿桐鄉",2,[69,75,89,91,92,98]],["林內鄉",2,[69,79,89,97]],["二崙鄉",2,[73,74,91,92,100]],["崙背鄉",2,[2,73,91,93,99,102]],["東勢鄉",2,[2,102,103,166,167]],["褒忠鄉",2,[2,93,100,101,103]],["元長鄉",2,[93,94,96,101,102,108,109,167]],["水林鄉",2,[64,94,110,167,168]],["朴子市",6,[12,64,110,111,112,169]],["大林鎮",6,[90,95,96,107,108,114]],["民雄鄉",6,[12,106,108,109,113,114,266,267]],["溪口鄉",6,[96,103,106,107,109]],["新港鄉",6,[12,94,103,107,108,110]],["六腳鄉",6,[12,64,94,104,105,109]],["義竹鄉",6,[105,112,169,225,227,234,261]],["鹿草鄉",6,[12,15,105,111,227]],["竹崎鄉",6,[14,107,114,116,266]],["梅山鄉",6,[95,106,107,113,116]],["大埔鄉",6,[13,14,116,206,226,240,241,351]],["阿里山鄉",6,[14,79,87,95,113,114,115,205,206]],["屏東市",1,[8,119,120,121,186,187]],["潮州鎮",1,[7,125,127,128]],["長治鄉",1,[117,120,121,123,126]],["麟洛鄉",1,[7,8,117,119,126]],["九如鄉",1,[117,119,122,123,187]],["里港鄉",1,[121,123,124,198,199]],["鹽埔鄉",1,[119,121,122,124,126,131]],["高樹鄉",1,[122,123,131,199,200]],["萬巒鄉",1,[7,118,126,127,133,134,135]],["內埔鄉",1,[7,119,120,123,125,131,133]],["新埤鄉",1,[1,118,125,128,129,135,171,173]],["崁頂鄉",1,[7,8,118,127,129,170,172]],["南州鄉",1,[127,128,170,173]],["琉球鄉",1,[170]],["三地門鄉",1,[123,124,126,132,133,200,204]],["霧臺鄉",1,[131,133,134,140,179,204,356]],["瑪家鄉",1,[125,126,131,132,134]],["泰武鄉",1,[125,132,133,135,356]],["來義鄉",1,[125,127,134,136,171,268,356]],["春日鄉",1,[135,137,171,176,268]],["獅子鄉",1,[136,174,176,177,268]],["鹿野鄉",0,[140,180,270,271]],["池上鄉",0,[143,180,270,271]],["延平鄉",0,[132,138,179,180,204,271]],["光復鄉",14,[142,319,364,365]],["瑞穗鄉",14,[141,275,276,319,364]],["富里鄉",14,[0,139,180,275,276,318]],["馬公市",12,[44,147,148,169]],["白沙鄉",12,[44,146]],["西嶼鄉",12,[145]],["望安鄉",12,[144]],["七美鄉",12,[144]],["暖暖區",15,[213,255,288,289,293,306]],["大安區",16,[151,331,333,335,337]],["文山區",16,[150,207,208,296,298,300,331,333,334]],["鹽埕區",7,[154,310,311,354]],["新興區",7,[154,310,311]],["前金區",7,[152,153,310,311]],["前鎮區",7,[17,185,310,317,354]],["頭城鎮",8,[21,212,274,304,305]],["南澳鄉",8,[18,28,30,183,223]],["竹北市",5,[31,32,34,35,159,272,359]],["新豐鄉",5,[34,158,312]],["苑裡鎮",4,[51,161,217,221,259]],["通霄鎮",4,[49,51,52,160,163]],["竹南鎮",4,[53,163,273,277]],["後龍鎮",4,[45,50,52,53,161,162]],["鹿港鎮",3,[57,58,60,165]],["福興鄉",3,[60,66,70,72,164]],["臺西鄉",2,[2,101,167]],["四湖鄉",2,[94,101,103,104,166,168]],["口湖鄉",2,[64,104,167]],["布袋鎮",6,[64,105,111,144,261]],["東港鎮",1,[128,129,130,172,173]],["枋寮鄉",1,[1,127,135,136,176]],["新園鄉",1,[8,128,170,186,249]],["林邊鄉",1,[1,127,129,170]],["車城鄉",1,[137,175,176,177,361]],["滿州鄉",1,[174,177,361]],["枋山鄉",1,[136,137,171,174]],["牡丹鄉",1,[137,174,175,268]],["臺東市",0,[3,4,179,357]],["卑南鄉",0,[132,140,178,180,356,357]],["東河鄉",0,[0,138,139,140,143,179,270]],["吉安鄉",14,[182,183,341]],["壽豐鄉",14,[181,183,319,364,365]],["秀林鄉",14,[88,157,181,182,223,341,342,364]],["楠梓區",7,[188,189,192,193,253,355]],["鳳山區",7,[17,155,186,190,310,311]],["大寮區",7,[8,17,117,172,185,187,190,249]],["大樹區",7,[117,121,186,188,189,190,193,198]],["大社區",7,[184,187,189,193]],["仁武區",7,[184,187,188,190,311,355]],["鳥松區",7,[185,186,187,189,311]],["岡山區",7,[192,193,194,195,196,251,252,253]],["橋頭區",7,[184,191,193,253]],["燕巢區",7,[184,187,188,191,192,194,198]],["田寮區",7,[191,193,195,198,203,245,246]],["阿蓮區",7,[191,194,196,244,245]],["路竹區",7,[191,195,197,243,244,250,251]],["湖內區",7,[196,243,250,279]],["旗山區",7,[122,187,193,194,199,202,203]],["美濃區",7,[122,124,198,200,202]],["六龜區",7,[124,131,199,201,202,204,205]],["甲仙區",7,[200,202,205,206,241]],["杉林區",7,[198,199,200,201,203,241]],["內門區",7,[194,198,202,241,242,246]],["茂林區",7,[131,132,140,200,205,271]],["桃源區",7,[87,116,200,201,204,206,271,276]],["那瑪夏區",7,[115,116,201,205,241]],["永和區",17,[151,296,332,333]],["新店區",17,[151,209,214,294,296,300]],["土城區",17,[208,294,296,297,299]],["蘆洲區",17,[211,303,339]],["五股區",17,[210,256,258,301,302,303,339]],["坪林區",17,[156,213,214,274,300,304]],["平溪區",17,[149,212,255,300,304,306]],["烏來區",17,[27,30,208,212,265,274,294,300]],["豐原區",11,[216,217,218,219,220,329,330]],["東勢區",11,[46,51,215,217,219,220,223]],["后里區",11,[51,160,215,216,218,221]],["神岡區",11,[41,215,217,221,278,330]],["新社區",11,[85,215,216,220,223,329,363]],["石岡區",11,[215,216,219]],["外埔區",11,[160,217,218,259,278]],["大肚區",11,[40,56,57,59,323,326,328]],["和平區",11,[30,38,46,55,85,88,157,183,216,219]],["新營區",18,[225,227,229,350,351]],["鹽水區",18,[111,224,227,229,234]],["白河區",18,[13,15,115,227,351]],["後壁區",18,[15,111,112,224,225,226,351]],["麻豆區",18,[229,231,233,234,235,238,343]],["下營區",18,[224,225,228,230,231,234,350]],["六甲區",18,[229,231,232,240,350,351]],["官田區",18,[228,229,230,232,343]],["大內區",18,[230,231,239,240,343,344]],["佳里區",18,[228,234,235,352,353]],["學甲區",18,[111,225,228,229,233,261,353]],["西港區",18,[228,233,238,262,352]],["新化區",18,[237,242,244,245,246,247,344]],["新市區",18,[236,238,247,262,343,344]],["安定區",18,[228,235,237,262,343]],["玉井區",18,[232,240,241,242,344]],["楠西區",18,[115,230,232,239,241,351]],["南化區",18,[115,201,202,203,206,239,240,242]],["左鎮區",18,[203,236,239,241,246,344]],["仁德區",18,[196,197,244,247,279,280]],["歸仁區",18,[195,196,236,243,245,247]],["關廟區",18,[194,195,236,244,246]],["龍崎區",18,[194,203,236,242,245]],["永康區",18,[236,237,243,244,248,262,280]],["北區",18,[247,262,280,282]],["林園區",7,[17,172,186]],["茄萣區",7,[196,197,251,279]],["永安區",7,[191,196,250,252]],["彌陀區",7,[191,251,253]],["梓官區",7,[184,191,192,252]],["淡水區",17,[257,258,340]],["瑞芳區",17,[149,213,289,290,291,304,305]],["林口區",17,[211,258,263,264,302]],["三芝區",17,[254,308,309,340]],["八里區",17,[211,254,256,339,340]],["大甲區",11,[160,221,260,278]],["大安區",11,[259,278]],["北門區",18,[111,169,234,353]],["安南區",18,[235,237,238,247,248,281,282,352]],["蘆竹區",19,[256,264,285,286,358]],["龜山區",19,[256,263,285,295,297,301,302]],["復興區",19,[30,33,38,214,283,294]],["東區",20,[13,14,107,113,267]],["西區",20,[12,13,15,107,266]],["達仁鄉",0,[135,136,137,177,269,356,357]],["大武鄉",0,[268,357]],["關山鎮",0,[138,139,180,271]],["海端鄉",0,[138,139,140,204,205,270,276]],["北區",21,[158,273,359]],["香山區",21,[162,272,277,359,360]],["礁溪鄉",8,[20,21,27,156,212,214]],["玉里鎮",14,[142,143,276,318,319]],["卓溪鄉",14,[87,142,143,205,271,275,364]],["頭份市",4,[9,10,53,162,273,360]],["清水區",11,[42,43,218,221,259,260]],["南區",18,[197,243,250,280,281,282]],["東區",18,[243,247,248,279,282]],["安平區",18,[262,279,282,347]],["中西區",18,[248,262,279,280,281]],["大溪區",19,[33,265,284,294,295,366,367]],["八德區",19,[283,285,295,358,366]],["桃園區",19,[263,264,284,295,358]],["大園區",19,[263,313,358]],["楊梅區",19,[32,34,312,358,366,367]],["七堵區",15,[149,293,306,307]],["仁愛區",15,[22,149,255,290,291,292,293]],["信義區",15,[255,289,291]],["中正區",15,[255,289,290,292]],["中山區",15,[289,291,293]],["安樂區",15,[149,288,289,292,307]],["三峽區",17,[208,209,214,265,283,295,297]],["鶯歌區",17,[264,283,284,285,294,297]],["中和區",17,[151,207,208,209,299,332]],["樹林區",17,[209,264,294,295,299,301]],["深坑區",17,[151,300,334]],["板橋區",17,[209,296,297,301,303,332]],["石碇區",17,[151,208,212,213,214,298,306,334]],["新莊區",17,[211,264,297,299,302,303]],["泰山區",17,[211,256,264,301]],["三重區",17,[210,211,299,301,332,336,339]],["雙溪區",17,[156,212,213,255,305]],["貢寮區",17,[156,255,304]],["汐止區",17,[149,213,288,300,307,334,338,339]],["萬里區",17,[288,293,306,308,339]],["金山區",17,[257,307,309,339,340]],["石門區",17,[257,308]],["苓雅區",7,[152,153,154,155,185,311,354]],["三民區",7,[152,153,154,185,189,190,310,354,355]],["新屋區",19,[34,159,287,313,358]],["觀音區",19,[286,312,358]],["北竿鄉",9,[22,315]],["東引鄉",9,[314]],["烈嶼鄉",10,[347]],["旗津區",7,[17,155,354]],["長濱鄉",0,[0,143,275,319]],["豐濱鄉",14,[141,142,182,275,318,365]],["霧峰區",11,[62,78,85,321,323,363]],["大里區",11,[320,322,323,362,363]],["南區",11,[321,323,325,326,362]],["烏日區",11,[56,62,222,320,321,322,326]],["中區",11,[325,327,362]],["西區",11,[322,324,326,327,328]],["南屯區",11,[222,322,323,325,328]],["北區",11,[324,325,328,329,362,363]],["西屯區",11,[40,41,42,222,325,326,327,329]],["北屯區",11,[41,215,219,327,328,330,363]],["潭子區",11,[41,215,218,329]],["信義區",16,[150,151,334,335]],["萬華區",16,[207,296,299,303,333,336]],["中正區",16,[150,151,207,332,336,337]],["南港區",16,[151,298,300,306,331,335,338]],["松山區",16,[150,331,334,337,338]],["大同區",16,[303,332,333,337,339]],["中山區",16,[150,333,335,336,338,339]],["內湖區",16,[306,334,335,337,339]],["士林區",16,[210,211,258,303,306,307,308,336,337,338,340]],["北投區",16,[254,257,258,308,339]],["花蓮市",14,[181,183,342]],["新城鄉",14,[183,341]],["善化區",18,[228,231,232,237,238,344]],["山上區",18,[232,236,237,239,242,343]],["北斗鎮",3,[5,71,75,346]],["田尾鄉",3,[5,6,63,68,71,345]],["金城鎮",10,[24,25,281,316]],["金沙鎮",10,[349]],["金湖鎮",10,[24,348]],["柳營區",18,[224,229,230,351]],["東山區",18,[115,224,226,227,230,240,350]],["七股區",18,[233,235,262,353]],["將軍區",18,[233,234,261,352]],["鼓山區",7,[152,155,310,311,317,355]],["左營區",7,[184,189,311,354]],["金峰鄉",0,[132,134,135,179,268,357]],["太麻里鄉",0,[178,179,268,269,356]],["中壢區",19,[263,284,285,286,287,312,313,366]],["東區",21,[31,158,272,273,360]],["寶山鄉",5,[10,31,37,273,277,359]],["恆春鎮",1,[174,175]],["東區",11,[321,322,324,327,363]],["太平區",11,[85,219,320,321,327,329,362]],["萬榮鄉",14,[87,88,141,142,182,183,276,365]],["鳳林鎮",14,[141,182,319,364]],["平鎮區",19,[283,284,287,358,367]],["龍潭區",19,[32,33,283,287,366]]]};
const COUNTIES = MAP.counties;               // 22 names
const TOWNS = MAP.towns;                     // [name, countyIdx, [neighbors]]
const N = TOWNS.length;                      // 368
const MAX_HP = 100, CAPTURE_HP = 55;
const MAX_PLAYERS = 200;                     // small-scale cap; beyond = spectator
const MAX_PER_IP = 5;
const MAX_CLICKS_PER_SEC = 8;
const MAX_BATCH = 32;
const MIN_BATCH_MS = 900;
const PROTECTION_MS = 8000;
const SHOUT_COOLDOWN_MS = 60000;
const CONTRIB_CAP = 1000;
// 軍階：累計貢獻＋出戰天數雙門檻，掛機不算（出戰日=當天有有效攻擊/防守）
const RANKS = [
  { name: "新兵", contrib: 0, days: 0, troops: 50 },
  { name: "伍長", contrib: 50, days: 1, troops: 100 },
  { name: "士官長", contrib: 150, days: 2, troops: 200 },
  { name: "連長", contrib: 300, days: 3, troops: 350 },
  { name: "營長", contrib: 600, days: 5, troops: 500 },
  { name: "旅長", contrib: 1000, days: 7, troops: 700 },
  { name: "師長", contrib: 1500, days: 10, troops: 850 },
  { name: "軍團長", contrib: 2500, days: 14, troops: 1000 },
];
function rankOf(rec) {
  let r = RANKS[0];
  for (const k of RANKS) if ((rec.contrib||0) >= k.contrib && (rec.battleDays||[]).length >= k.days) r = k;
  return r;
}
function taipeiDate() { return new Date(Date.now() + 8*3600e3).toISOString().slice(0,10); }
const BASE_DMG = 12;

function seasonId(now) {
  // UTC+8, 7-day seasons anchored to epoch weeks in Taipei time.
  const tpe = now + 8 * 3600e3;
  return Math.floor(tpe / (7 * 86400e3));
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export class WarRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map(); // ws -> {token,name,home,faction,ipHash,spectator,lastSeq,lastBatchAt,clicks:[],shoutAt}
    this.loaded = null;
    this.dirty = new Set();
    this.events = [];
    this.msgCount = 0;
    this.broadcastTimer = null;
  }

  async load() {
    if (this.loaded) return this.loaded;
    this.loaded = (async () => {
      const saved = await this.state.storage.get("room");
      const sid = seasonId(Date.now());
      if (saved && saved.season === sid) {
        this.owner = saved.owner; this.hp = saved.hp;
        this.version = saved.version || 0;
        this.players = saved.players || {}; this.lossLog = saved.lossLog || [];
        this.settledSeason = saved.settledSeason ?? null;
      } else {
        // New season (or first run): settle previous season idempotently, reset map.
        if (saved && this.settledSeason !== saved.season) {
          await this.state.storage.put("settled:" + saved.season, {
            season: saved.season, at: Date.now(),
            ranking: this.rankingOf(saved.owner),
          });
        }
        this.owner = TOWNS.map(t => t[1]);
        this.hp = TOWNS.map(() => MAX_HP);
        this.version = 0;
        this.players = {}; this.lossLog = [];
        this.settledSeason = saved ? saved.season : null;
        await this.persist();
      }
      this.season = sid;
      this.lastHitAt = new Array(N).fill(0);
      this.attackSince = new Array(N).fill(0);
      this.protectedUntil = new Array(N).fill(0);
    })();
    return this.loaded;
  }

  rankingOf(owner) {
    const counts = new Array(COUNTIES.length).fill(0);
    owner.forEach(o => counts[o]++);
    return counts.map((towns, i) => ({ county: COUNTIES[i], towns }))
      .sort((a, b) => b.towns - a.towns);
  }

  async persist() {
    await this.state.storage.put("room", {
      season: this.season, owner: this.owner, hp: this.hp,
      version: this.version, players: this.players, lossLog: this.lossLog.slice(-200),
      settledSeason: this.settledSeason,
    });
  }

  onlineCounts() {
    let total = 0; const byCounty = {}, byTown = {};
    for (const s of this.sessions.values()) {
      if (s.spectator) continue;
      total++;
      byCounty[s.faction] = (byCounty[s.faction] || 0) + 1;
      byTown[s.home] = (byTown[s.home] || 0) + 1;
    }
    return { total, byCounty, byTown };
  }

  applyRegen(now) {
    // Offline garrisons slowly refill: 1 hp/s after 60s without attack, cap MAX_HP.
    for (let i = 0; i < N; i++) {
      if (this.hp[i] >= MAX_HP) continue;
      const idle = now - (this.lastHitAt[i] || 0);
      if (this.lastHitAt[i] && idle > 60000) {
        this.hp[i] = Math.min(MAX_HP, this.hp[i] + (idle - 60000) / 1000);
        this.lastHitAt[i] = now - 60000;
      }
    }
  }

  regenTroops(rec) {
    const cap = rankOf(rec).troops;
    const now = Date.now();
    const gained = Math.floor((now - (rec.troopsAt || now)) / 60000) * Math.ceil(cap / 60); // full refill ~1h
    rec.troops ??= cap;
    if (gained > 0) { rec.troops = Math.min(cap, rec.troops + gained); rec.troopsAt = now; }
    if (rec.troops > cap) rec.troops = cap;
    return rec.troops;
  }

  snapshotFor(sess) {
    this.applyRegen(Date.now());
    const oc = this.onlineCounts();
    return {
      type: "snapshot", version: this.version, season: this.season,
      owner: this.owner, hp: this.hp.map(v => Math.round(v)),
      online: { total: oc.total, county: oc.byCounty[sess.faction] || 0, town: oc.byTown[sess.home] || 0 },
      spectator: !!sess.spectator,
      you: { faction: sess.faction, home: sess.home, name: sess.name,
             contrib: (this.players[sess.token] || {}).contrib || 0,
             coins: (this.players[sess.token] || {}).coins || 0,
             exp: (this.players[sess.token] || {}).exp || 0,
             titles: (this.players[sess.token] || {}).titles || [],
             items: (this.players[sess.token] || {}).items || {},
             cosmetics: (this.players[sess.token] || {}).cosmetics || [],
             rank: rankOf(this.players[sess.token] || {}).name,
             troops: this.players[sess.token] ? this.regenTroops(this.players[sess.token]) : 0,
             troopCap: rankOf(this.players[sess.token] || {}).troops },
      ranking: this.rankingOf(this.owner).slice(0, 5),
      serverTime: Date.now(),
    };
  }

  async fetch(request) {
    await this.load();
    this.settleNightly();
    const url = new URL(request.url);
    if (url.pathname === "/snapshot") {
      const oc = this.onlineCounts();
      return new Response(JSON.stringify({
        version: this.version, season: this.season,
        owner: this.owner, hp: this.hp.map(v => Math.round(v)),
        onlineTotal: oc.total, ranking: this.rankingOf(this.owner).slice(0, 5),
      }), { headers: { "Content-Type": "application/json", ...CORS } });
    }
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 426, headers: CORS });
    }
    const token = (url.searchParams.get("token") || "").slice(0, 64);
    const home = Math.max(0, Math.min(N - 1, parseInt(url.searchParams.get("home") || "0", 10) || 0));
    let name = (url.searchParams.get("name") || "守護者").slice(0, 10).replace(/[<>&"]/g, "");
    if (!token) return new Response("token required", { status: 400, headers: CORS });
    const ipHash = url.searchParams.get("iph") || hashStr(request.headers.get("cf-connecting-ip") || "unknown");

    // Same token: kick old connection (one person, one seat).
    for (const [ws, s] of this.sessions) {
      if (s.token === token) { try { ws.close(4001, "replaced"); } catch {} this.sessions.delete(ws); }
    }
    const playerCount = [...this.sessions.values()].filter(s => !s.spectator).length;
    const ipCount = [...this.sessions.values()].filter(s => s.ipHash === ipHash && !s.spectator).length;
    const spectator = playerCount >= MAX_PLAYERS || ipCount >= MAX_PER_IP;

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const sess = {
      token, name, home, faction: TOWNS[home][1], ipHash, spectator,
      lastSeq: 0, lastBatchAt: 0, clicks: [], shoutAt: 0,
    };
    // Season hometown lock: first home this season wins.
    const rec = this.players[token];
    if (rec) { rec.coins ??= 50; rec.exp ??= 0; rec.titles ??= []; rec.items ??= { heal: 1, double: 0 }; rec.cosmetics ??= []; rec.nightly ??= 0; rec.battleDays ??= []; rec.troops ??= 50; rec.troopsAt ??= Date.now(); }
    if (rec && rec.season === this.season && rec.home !== home) {
      sess.home = rec.home; sess.faction = TOWNS[rec.home][1];
    } else if (!rec || rec.season !== this.season) {
      this.players[token] = { name, home, season: this.season, contrib: 0, captures: {}, coins: 50, exp: 0, titles: [], items: { heal: 1, double: 0 }, cosmetics: [], nightly: 0, lastNightly: null, battleDays: [], troops: 50, troopsAt: Date.now() };
    } else {
      rec.name = name;
    }
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ token, name: sess.name, home: sess.home, faction: sess.faction, ipHash, spectator });
    this.sessions.set(server, sess);
    const snap = this.snapshotFor(sess);
    const rec2 = this.players[token];
    if (rec2 && rec2.lastSeen) {
      snap.report = this.lossLog.filter(e => e.faction === sess.faction && e.at > rec2.lastSeen).slice(-20);
    } else snap.report = [];
    if (rec2) rec2.lastSeen = Date.now();
    server.send(JSON.stringify(snap));
    this.scheduleBroadcast();
    return new Response(null, { status: 101, webSocket: client });
  }

  sessionOf(ws) {
    let s = this.sessions.get(ws);
    if (!s) {
      const a = ws.deserializeAttachment() || {};
      s = { ...a, lastSeq: 0, lastBatchAt: 0, clicks: [], shoutAt: 0 };
      this.sessions.set(ws, s);
    }
    return s;
  }

  async webSocketMessage(ws, raw) {
    await this.load();
    this.msgCount++;
    const sess = this.sessionOf(ws);
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === "ping") { ws.send(JSON.stringify({ type: "pong", t: Date.now() })); return; }
    if (sess.spectator) {
      ws.send(JSON.stringify({ type: "reject", reason: "spectator", note: "人數已滿，先觀戰" }));
      return;
    }
    if (msg.type === "hit") this.handleHit(ws, sess, msg);
    else if (msg.type === "shout") this.handleShout(ws, sess, msg);
    else if (msg.type === "buy") this.handleBuy(ws, sess, msg);
  }

  handleHit(ws, sess, msg) {
    const now = Date.now();
    const idx = msg.idx | 0;
    const count = msg.count | 0;
    const seq = msg.seq | 0;
    const reject = reason => ws.send(JSON.stringify({ type: "reject", reason, seq }));
    if (idx < 0 || idx >= N || count < 1) return reject("bad-target");
    if (count > MAX_BATCH) return reject("batch-too-big");
    if (seq <= sess.lastSeq) return reject("replay");
    if (now - sess.lastBatchAt < MIN_BATCH_MS && sess.lastBatchAt) return reject("too-fast");
    // Sliding window: max 8 clicks/sec.
    sess.clicks = sess.clicks.filter(t => now - t < 1000);
    const allowed = Math.max(0, MAX_CLICKS_PER_SEC - sess.clicks.length);
    const clicks = Math.min(count, allowed);
    sess.lastSeq = seq;
    sess.lastBatchAt = now;
    if (clicks === 0) return reject("rate-limit");
    for (let i = 0; i < clicks; i++) sess.clicks.push(now);

    const faction = sess.faction;
    const rec = this.players[sess.token];
    const territory = this.owner.filter(o => o === faction).length;

    if (this.owner[idx] === faction) {
      // Heal own town.
      const heal = BASE_DMG * clicks * (idx === sess.home ? 1.5 : 1);
      const before = this.hp[idx];
      this.hp[idx] = Math.min(MAX_HP, this.hp[idx] + heal);
      if (this.hp[idx] > before && rec && rec.contrib < CONTRIB_CAP) { rec.contrib += 1; rec.nightly = (rec.nightly||0)+1; }
      this.dirty.add(idx); this.version++;
      this.scheduleBroadcast();
      return;
    }
    // Attack: must border own territory (or be adjacent to home when亡國).
    const borders = TOWNS[idx][2].some(j => this.owner[j] === faction);
    const exile = territory === 0 && (idx === sess.home || TOWNS[idx][2].includes(sess.home));
    if (!borders && !exile) return reject("not-adjacent");
    if (now < this.protectedUntil[idx]) return reject("protected");

    // Computer pure defense: heal since last hit, weaker with more real defenders.
    const defender = this.owner[idx];
    const oc = this.onlineCounts();
    const defendersOnline = oc.byCounty[defender] || 0;
    const defTerritory = this.owner.filter(o => o === defender).length;
    if (!this.attackSince[idx] || now - this.lastHitAt[idx] > 4000) this.attackSince[idx] = now;
    const fatigue = now - this.attackSince[idx] > 30000 ? 0.35 : 1;
    const garrison = [...this.sessions.values()]
      .filter(x => !x.spectator && x.home === idx)
      .reduce((sum, x) => sum + Math.min(200, (this.players[x.token] || {}).troops || 0), 0);
    const healRate = (20 * Math.max(0, 1 - defendersOnline / 20) + Math.min(10, garrison / 50))
      * Math.max(0.55, Math.min(1.15, 38 / Math.max(1, defTerritory))) * fatigue;
    if (this.lastHitAt[idx]) {
      const elapsed = Math.min(1, (now - this.lastHitAt[idx]) / 1000);
      this.hp[idx] = Math.min(MAX_HP, this.hp[idx] + healRate * elapsed);
    }
    this.lastHitAt[idx] = now;

    // 軍團帶兵：攻城消耗兵力換傷害加成，封頂 +50%，老玩家不碾壓新人
    if (rec) {
      const d = taipeiDate();
      rec.battleDays ??= [];
      if (!rec.battleDays.includes(d)) rec.battleDays.push(d);
      this.regenTroops(rec);
      const spend = Math.min(rec.troops || 0, clicks * 2);
      rec.troops -= spend;
      var troopBonus = 1 + Math.min(0.5, spend / 100);
    }
    let mult = (typeof troopBonus === "number" ? troopBonus : 1);
    if (TOWNS[idx][1] === faction) mult *= 1.5;               // reclaim home county
    if (territory === 0) mult *= 3;                            // 亡國
    else if (territory < 38) mult *= 1 + (38 - territory) / 38 * 0.5; // weak-side
    this.hp[idx] -= BASE_DMG * clicks * mult;
    // Offline hometown shield: faction with zero real players online cannot
    // lose a registered player's hometown (border towns can still fall).
    const isSomeonesHome = Object.values(this.players).some(p => p.home === idx && p.season === this.season);
    if (isSomeonesHome && defendersOnline === 0 && this.hp[idx] < 1) this.hp[idx] = 1;
    this.dirty.add(idx); this.version++;

    if (this.hp[idx] <= 0) {
      const from = this.owner[idx];
      this.owner[idx] = faction;
      this.hp[idx] = CAPTURE_HP;
      this.protectedUntil[idx] = now + PROTECTION_MS;
      this.attackSince[idx] = 0;
      if (rec && rec.contrib < CONTRIB_CAP) {
        const n = (rec.captures[idx] || 0) + 1;
        rec.captures[idx] = n;
        const gain = Math.round(10 * Math.pow(0.5, n - 1));
        rec.contrib += gain; rec.nightly = (rec.nightly||0) + gain;
        rec.coins = (rec.coins||0) + 14; rec.exp = (rec.exp||0) + 20;
      }
      this.lossLog.push({ faction: from, idx, town: TOWNS[idx][0], by: sess.name, byCounty: COUNTIES[faction], at: now });
      if (this.lossLog.length > 200) this.lossLog.splice(0, this.lossLog.length - 200);
      this.events.push({
        kind: "capture", idx, town: TOWNS[idx][0],
        from: COUNTIES[from], to: COUNTIES[faction], by: sess.name, at: now,
      });
      this.persist();
    }
    this.scheduleBroadcast();
  }

  static SHOP = {
    heal:   { price: 30,  name: "補血包", cap: 5 },
    double: { price: 50,  name: "加倍卡", cap: 3 },
    rename: { price: 100, name: "改名一次（免等冷卻）", cap: 1 },
    flag:   { price: 200, name: "戰旗外觀", cap: 1 },
    frame:  { price: 200, name: "頭像框", cap: 1 },
    shoutFx:{ price: 80,  name: "喊話特效", cap: 1 },
    troops: { price: 40,  name: "補充兵力（每日上限3次）", cap: 99 },
  };

  handleBuy(ws, sess, msg) {
    const item = WarRoom.SHOP[msg.item];
    const rec = this.players[sess.token];
    if (!item || !rec) return ws.send(JSON.stringify({ type: "reject", reason: "bad-item" }));
    const owned = (msg.item === "heal" || msg.item === "double")
      ? (rec.items[msg.item] || 0)
      : (rec.cosmetics.includes(msg.item) ? 1 : 0);
    if (owned >= item.cap) return ws.send(JSON.stringify({ type: "reject", reason: "item-cap" }));
    if ((rec.coins || 0) < item.price) return ws.send(JSON.stringify({ type: "reject", reason: "no-coins" }));
    if (msg.item === "troops") {
      const d = taipeiDate();
      if (rec.troopBuyDate !== d) { rec.troopBuyDate = d; rec.troopBuyCount = 0; }
      if ((rec.troopBuyCount || 0) >= 3) return ws.send(JSON.stringify({ type: "reject", reason: "item-cap" }));
      rec.troopBuyCount++;
      rec.coins -= item.price;
      this.regenTroops(rec);
      rec.troops = Math.min(rankOf(rec).troops, (rec.troops || 0) + Math.ceil(rankOf(rec).troops / 2));
      this.persist();
      return ws.send(JSON.stringify({ type: "bought", item: "troops", coins: rec.coins, troops: rec.troops, troopCap: rankOf(rec).troops }));
    }
    rec.coins -= item.price;
    if (msg.item === "heal" || msg.item === "double") rec.items[msg.item] = owned + 1;
    else if (msg.item === "rename") rec.renameCredit = (rec.renameCredit || 0) + 1;
    else rec.cosmetics.push(msg.item);
    this.persist();
    ws.send(JSON.stringify({ type: "bought", item: msg.item, coins: rec.coins, items: rec.items, cosmetics: rec.cosmetics }));
  }

  // Nightly settlement (lazy, idempotent per Taipei date): players with
  // nightly contrib >= 10 earn coins/exp; winning county members get honor.
  settleNightly() {
    const tpe = new Date(Date.now() + 8 * 3600e3);
    const dateKey = tpe.toISOString().slice(0, 10);
    const hour = tpe.getUTCHours();
    if (hour < 22 && hour >= 20) return; // battle in progress
    let changed = false;
    const ranking = this.rankingOf(this.owner);
    const winner = ranking[0].county;
    for (const rec of Object.values(this.players)) {
      if (rec.lastNightly === dateKey) continue;
      if ((rec.nightly || 0) >= 10) {
        rec.coins = (rec.coins || 0) + rec.nightly * 2;
        rec.exp = (rec.exp || 0) + rec.nightly * 3;
        if (COUNTIES[TOWNS[rec.home][1]] === winner) {
          const title = dateKey.slice(5) + " 戰役勝方";
          if (!rec.titles.includes(title)) rec.titles.push(title);
        }
        changed = true;
      }
      rec.nightly = 0;
      rec.lastNightly = dateKey;
    }
    if (changed) this.persist();
  }

  handleShout(ws, sess, msg) {
    const now = Date.now();
    if (now - sess.shoutAt < SHOUT_COOLDOWN_MS) {
      ws.send(JSON.stringify({ type: "reject", reason: "shout-cooldown",
        remainMs: SHOUT_COOLDOWN_MS - (now - sess.shoutAt) }));
      return;
    }
    sess.shoutAt = now;
    const idx = Math.max(0, Math.min(N - 1, msg.idx | 0));
    const note = {
      type: "shout", idx, town: TOWNS[idx][0], county: COUNTIES[sess.faction],
      hp: Math.round(this.hp[idx]), by: sess.name, at: now,
    };
    for (const [peer, s] of this.sessions) {
      if (s.faction === sess.faction && peer !== ws) {
        try { peer.send(JSON.stringify(note)); } catch {}
      }
    }
    ws.send(JSON.stringify({ type: "shout-ok", cooldownMs: SHOUT_COOLDOWN_MS }));
  }

  scheduleBroadcast() {
    if (this.broadcastTimer) return;
    this.broadcastTimer = setTimeout(() => {
      this.broadcastTimer = null;
      this.broadcast();
    }, 1000);
  }

  broadcast() {
    if (!this.dirty.size && !this.events.length && this.sessions.size === 0) return;
    const oc = this.onlineCounts();
    const changed = [...this.dirty].map(i => [i, this.owner[i], Math.round(this.hp[i])]);
    const events = this.events.splice(0);
    this.dirty.clear();
    for (const [ws, s] of this.sessions) {
      try {
        ws.send(JSON.stringify({
          type: "delta", version: this.version, changed, events,
          online: { total: oc.total, county: oc.byCounty[s.faction] || 0, town: oc.byTown[s.home] || 0 },
          ranking: this.rankingOf(this.owner).slice(0, 5),
        }));
      } catch { this.sessions.delete(ws); }
    }
  }

  async webSocketClose(ws) {
    const s = this.sessions.get(ws);
    if (s && this.players[s.token]) { this.players[s.token].lastSeen = Date.now(); this.persist(); }
    this.sessions.delete(ws);
    this.scheduleBroadcast();
  }
  async webSocketError(ws) {
    this.sessions.delete(ws);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    const stub = env.WAR_ROOM.get(env.WAR_ROOM.idFromName("taiwan-season-room"));
    if (url.pathname === "/snapshot") {
      // Spectator snapshot via edge cache (10s) — spectators don't hit the DO.
      const cache = caches.default;
      const cacheKey = new Request(url.origin + "/snapshot", request);
      let resp = await cache.match(cacheKey);
      if (!resp) {
        resp = await stub.fetch(request);
        resp = new Response(resp.body, resp);
        resp.headers.set("Cache-Control", "public, max-age=10");
        ctx.waitUntil(cache.put(cacheKey, resp.clone()));
      }
      return resp;
    }
    if (url.pathname === "/ws" || url.pathname === "/health") {
      if (url.pathname === "/health") {
        return new Response(JSON.stringify({ ok: true, room: "taiwan-season-room", cap: MAX_PLAYERS, iph: hashStr(request.headers.get("cf-connecting-ip") || "unknown") }),
          { headers: { "Content-Type": "application/json", ...CORS } });
      }
      const u = new URL(request.url);
      u.searchParams.set("iph", hashStr(request.headers.get("cf-connecting-ip") || "unknown"));
      return stub.fetch(new Request(u, request));
    }
    return new Response(JSON.stringify({
      service: "taiwan-township-war multiplayer (small-scale test)",
      endpoints: ["/ws?token=&home=&name=", "/snapshot", "/health"],
      cap: MAX_PLAYERS,
    }), { headers: { "Content-Type": "application/json", ...CORS } });
  },
};
