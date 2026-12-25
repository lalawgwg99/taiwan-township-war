// Taiwan township war — multiplayer room (small-scale test).
// Server-authoritative: adjacency, damage, multipliers, anti-cheat all here.
// Frontend only sends intent. No fake online counts: counts are real sockets.
const MAP = {"counties": ["台東縣", "屏東縣", "雲林縣", "彰化縣", "苗栗縣", "新竹縣", "嘉義縣", "高雄市", "宜蘭縣", "連江縣", "金門縣", "台中市", "澎湖縣", "南投縣", "花蓮縣", "基隆市", "台北市", "新北市", "台南市", "桃園市", "嘉義市", "新竹市"], "towns": [["成功鎮", 0, [143, 180, 318], 2], ["佳冬鄉", 1, [127, 171, 173], 2], ["麥寮鄉", 2, [73, 100, 101, 102, 166], 2], ["綠島鄉", 0, [178], 2], ["蘭嶼鄉", 0, [178], 1], ["田中鎮", 3, [6, 69, 75, 81, 345, 346], 0], ["社頭鄉", 3, [5, 16, 68, 76, 81, 346], 0], ["竹田鄉", 1, [8, 118, 120, 125, 126, 128], 0], ["萬丹鄉", 1, [7, 117, 120, 128, 172, 186], 0], ["三灣鄉", 4, [10, 11, 53, 54, 277], 0], ["峨眉鄉", 5, [9, 11, 37, 277, 360], 0], ["南庄鄉", 4, [9, 10, 37, 39, 54, 55], 1], ["太保市", 6, [15, 105, 107, 109, 110, 112, 267], 0], ["中埔鄉", 6, [14, 15, 115, 226, 266, 267], 0], ["番路鄉", 6, [13, 113, 115, 116, 266], 1], ["水上鄉", 6, [12, 13, 112, 226, 227, 267], 0], ["員林市", 3, [6, 62, 65, 67, 68, 76], 0], ["小港區", 7, [155, 185, 186, 249, 317], 2], ["蘇澳鎮", 8, [19, 28, 157], 1], ["五結鄉", 8, [18, 20, 21, 26, 27, 28, 29], 2], ["宜蘭市", 8, [19, 21, 27, 274], 0], ["壯圍鄉", 8, [19, 20, 156, 274], 2], ["南竿鄉", 9, [23, 289, 314], 2], ["莒光鄉", 9, [22], 2], ["金寧鄉", 10, [347, 349], 2], ["烏坵鄉", 10, [347], 2], ["羅東鎮", 8, [19, 28, 29], 0], ["員山鄉", 8, [19, 20, 29, 30, 214, 274], 1], ["冬山鄉", 8, [18, 19, 26, 29, 30, 157], 0], ["三星鄉", 8, [19, 26, 27, 28, 30], 0], ["大同鄉", 8, [27, 28, 29, 38, 157, 214, 223, 265], 1], ["竹東鎮", 5, [35, 36, 37, 39, 158, 359, 360], 0], ["新埔鎮", 5, [33, 34, 35, 158, 287, 367], 0], ["關西鎮", 5, [32, 35, 36, 38, 265, 283, 367], 0], ["湖口鄉", 5, [32, 158, 159, 287, 312], 0], ["芎林鄉", 5, [31, 32, 33, 36, 158], 0], ["橫山鄉", 5, [31, 33, 35, 38, 39], 0], ["北埔鄉", 5, [10, 11, 31, 39, 360], 0], ["尖石鄉", 5, [30, 33, 36, 39, 55, 223, 265], 1], ["五峰鄉", 5, [11, 31, 36, 37, 38, 55], 1], ["龍井區", 11, [42, 43, 59, 222, 328], 2], ["大雅區", 11, [42, 218, 328, 329, 330], 0], ["沙鹿區", 11, [40, 41, 43, 278, 328], 0], ["梧棲區", 11, [40, 42, 278], 2], ["湖西鄉", 12, [144, 145], 2], ["苗栗市", 4, [48, 49, 50, 52, 163], 0], ["卓蘭鎮", 4, [47, 51, 55, 216, 223], 1], ["大湖鄉", 4, [46, 48, 49, 51, 54, 55], 0], ["公館鄉", 4, [45, 47, 49, 50, 54], 0], ["銅鑼鄉", 4, [45, 47, 48, 51, 52, 161], 0], ["頭屋鄉", 4, [45, 48, 53, 54, 163], 0], ["三義鄉", 4, [46, 47, 49, 160, 161, 216, 217], 1], ["西湖鄉", 4, [45, 49, 161, 163], 0], ["造橋鄉", 4, [9, 50, 54, 162, 163, 277], 0], ["獅潭鄉", 4, [9, 11, 47, 48, 50, 53, 55], 0], ["泰安鄉", 4, [11, 38, 39, 46, 47, 54, 223], 1], ["彰化市", 3, [57, 60, 61, 62, 222, 323], 0], ["和美鎮", 3, [56, 58, 59, 60, 164, 222], 0], ["線西鄉", 3, [57, 59, 164], 2], ["伸港鄉", 3, [40, 57, 58, 222], 2], ["秀水鄉", 3, [56, 57, 61, 65, 66, 164, 165], 0], ["花壇鄉", 3, [56, 60, 62, 65], 0], ["芬園鄉", 3, [16, 56, 61, 65, 76, 78, 320, 323], 0], ["溪湖鎮", 3, [66, 67, 68, 70, 71, 346], 0], ["東石鄉", 6, [104, 105, 110, 168, 169], 2], ["大村鄉", 3, [16, 60, 61, 62, 66, 67], 0], ["埔鹽鄉", 3, [60, 63, 65, 67, 70, 165], 0], ["埔心鄉", 3, [16, 63, 65, 66, 68], 0], ["永靖鄉", 3, [6, 16, 63, 67, 346], 0], ["二水鄉", 3, [5, 75, 79, 81, 97, 98], 0], ["二林鎮", 3, [63, 66, 71, 72, 73, 74, 165], 0], ["埤頭鄉", 3, [63, 70, 74, 75, 345, 346], 0], ["芳苑鄉", 3, [70, 73, 165], 2], ["大城鄉", 3, [2, 70, 72, 74, 99, 100], 2], ["竹塘鄉", 3, [70, 71, 73, 75, 92, 99], 0], ["溪州鄉", 3, [5, 69, 71, 74, 92, 97, 345], 0], ["南投市", 13, [6, 16, 62, 78, 81, 83], 0], ["埔里鎮", 13, [84, 85, 88], 1], ["草屯鎮", 13, [62, 76, 83, 85, 320], 0], ["竹山鎮", 13, [69, 80, 81, 82, 87, 89, 95, 98, 116], 1], ["集集鎮", 13, [79, 81, 82, 83, 86], 0], ["名間鄉", 13, [5, 6, 69, 76, 79, 80, 83], 0], ["鹿谷鄉", 13, [79, 80, 86, 87], 1], ["中寮鄉", 13, [76, 78, 80, 81, 85, 86], 0], ["魚池鄉", 13, [77, 85, 86, 87, 88], 1], ["國姓鄉", 13, [77, 78, 83, 84, 86, 88, 219, 223, 320, 363], 1], ["水里鄉", 13, [80, 82, 83, 84, 85, 87], 1], ["信義鄉", 13, [79, 82, 84, 86, 88, 116, 205, 276, 364], 1], ["仁愛鄉", 13, [77, 84, 85, 87, 183, 223, 364], 1], ["斗六市", 2, [79, 90, 91, 95, 97, 98], 0], ["斗南鎮", 2, [89, 91, 95, 96, 106], 0], ["虎尾鎮", 2, [89, 90, 92, 93, 96, 97, 99, 100], 0], ["西螺鎮", 2, [74, 75, 91, 97, 99], 0], ["土庫鎮", 2, [91, 96, 100, 102, 103], 0], ["北港鎮", 2, [103, 104, 109, 110, 167], 0], ["古坑鄉", 2, [79, 89, 90, 106, 114, 116], 0], ["大埤鄉", 2, [90, 91, 93, 103, 106, 108], 0], ["莿桐鄉", 2, [69, 75, 89, 91, 92, 98], 0], ["林內鄉", 2, [69, 79, 89, 97], 0], ["二崙鄉", 2, [73, 74, 91, 92, 100], 0], ["崙背鄉", 2, [2, 73, 91, 93, 99, 102], 0], ["東勢鄉", 2, [2, 102, 103, 166, 167], 0], ["褒忠鄉", 2, [2, 93, 100, 101, 103], 0], ["元長鄉", 2, [93, 94, 96, 101, 102, 108, 109, 167], 0], ["水林鄉", 2, [64, 94, 110, 167, 168], 0], ["朴子市", 6, [12, 64, 110, 111, 112, 169], 0], ["大林鎮", 6, [90, 95, 96, 107, 108, 114], 0], ["民雄鄉", 6, [12, 106, 108, 109, 113, 114, 266, 267], 0], ["溪口鄉", 6, [96, 103, 106, 107, 109], 0], ["新港鄉", 6, [12, 94, 103, 107, 108, 110], 0], ["六腳鄉", 6, [12, 64, 94, 104, 105, 109], 0], ["義竹鄉", 6, [105, 112, 169, 225, 227, 234, 261], 0], ["鹿草鄉", 6, [12, 15, 105, 111, 227], 0], ["竹崎鄉", 6, [14, 107, 114, 116, 266], 1], ["梅山鄉", 6, [95, 106, 107, 113, 116], 1], ["大埔鄉", 6, [13, 14, 116, 206, 226, 240, 241, 351], 0], ["阿里山鄉", 6, [14, 79, 87, 95, 113, 114, 115, 205, 206], 1], ["屏東市", 1, [8, 119, 120, 121, 186, 187], 0], ["潮州鎮", 1, [7, 125, 127, 128], 0], ["長治鄉", 1, [117, 120, 121, 123, 126], 0], ["麟洛鄉", 1, [7, 8, 117, 119, 126], 0], ["九如鄉", 1, [117, 119, 122, 123, 187], 0], ["里港鄉", 1, [121, 123, 124, 198, 199], 0], ["鹽埔鄉", 1, [119, 121, 122, 124, 126, 131], 0], ["高樹鄉", 1, [122, 123, 131, 199, 200], 0], ["萬巒鄉", 1, [7, 118, 126, 127, 133, 134, 135], 0], ["內埔鄉", 1, [7, 119, 120, 123, 125, 131, 133], 0], ["新埤鄉", 1, [1, 118, 125, 128, 129, 135, 171, 173], 0], ["崁頂鄉", 1, [7, 8, 118, 127, 129, 170, 172], 0], ["南州鄉", 1, [127, 128, 170, 173], 0], ["琉球鄉", 1, [170], 2], ["三地門鄉", 1, [123, 124, 126, 132, 133, 200, 204], 1], ["霧臺鄉", 1, [131, 133, 134, 140, 179, 204, 356], 1], ["瑪家鄉", 1, [125, 126, 131, 132, 134], 1], ["泰武鄉", 1, [125, 132, 133, 135, 356], 1], ["來義鄉", 1, [125, 127, 134, 136, 171, 268, 356], 1], ["春日鄉", 1, [135, 137, 171, 176, 268], 1], ["獅子鄉", 1, [136, 174, 176, 177, 268], 1], ["鹿野鄉", 0, [140, 180, 270, 271], 0], ["池上鄉", 0, [143, 180, 270, 271], 0], ["延平鄉", 0, [132, 138, 179, 180, 204, 271], 1], ["光復鄉", 14, [142, 319, 364, 365], 0], ["瑞穗鄉", 14, [141, 275, 276, 319, 364], 0], ["富里鄉", 14, [0, 139, 180, 275, 276, 318], 1], ["馬公市", 12, [44, 147, 148, 169], 2], ["白沙鄉", 12, [44, 146], 2], ["西嶼鄉", 12, [145], 2], ["望安鄉", 12, [144], 2], ["七美鄉", 12, [144], 2], ["暖暖區", 15, [213, 255, 288, 289, 293, 306], 0], ["大安區", 16, [151, 331, 333, 335, 337], 0], ["文山區", 16, [150, 207, 208, 296, 298, 300, 331, 333, 334], 0], ["鹽埕區", 7, [154, 310, 311, 354], 0], ["新興區", 7, [154, 310, 311], 0], ["前金區", 7, [152, 153, 310, 311], 0], ["前鎮區", 7, [17, 185, 310, 317, 354], 0], ["頭城鎮", 8, [21, 212, 274, 304, 305], 2], ["南澳鄉", 8, [18, 28, 30, 183, 223], 1], ["竹北市", 5, [31, 32, 34, 35, 159, 272, 359], 2], ["新豐鄉", 5, [34, 158, 312], 2], ["苑裡鎮", 4, [51, 161, 217, 221, 259], 2], ["通霄鎮", 4, [49, 51, 52, 160, 163], 2], ["竹南鎮", 4, [53, 163, 273, 277], 2], ["後龍鎮", 4, [45, 50, 52, 53, 161, 162], 2], ["鹿港鎮", 3, [57, 58, 60, 165], 2], ["福興鄉", 3, [60, 66, 70, 72, 164], 0], ["臺西鄉", 2, [2, 101, 167], 2], ["四湖鄉", 2, [94, 101, 103, 104, 166, 168], 2], ["口湖鄉", 2, [64, 104, 167], 2], ["布袋鎮", 6, [64, 105, 111, 144, 261], 2], ["東港鎮", 1, [128, 129, 130, 172, 173], 2], ["枋寮鄉", 1, [1, 127, 135, 136, 176], 2], ["新園鄉", 1, [8, 128, 170, 186, 249], 0], ["林邊鄉", 1, [1, 127, 129, 170], 2], ["車城鄉", 1, [137, 175, 176, 177, 361], 2], ["滿州鄉", 1, [174, 177, 361], 2], ["枋山鄉", 1, [136, 137, 171, 174], 2], ["牡丹鄉", 1, [137, 174, 175, 268], 1], ["臺東市", 0, [3, 4, 179, 357], 2], ["卑南鄉", 0, [132, 140, 178, 180, 356, 357], 1], ["東河鄉", 0, [0, 138, 139, 140, 143, 179, 270], 2], ["吉安鄉", 14, [182, 183, 341], 2], ["壽豐鄉", 14, [181, 183, 319, 364, 365], 2], ["秀林鄉", 14, [88, 157, 181, 182, 223, 341, 342, 364], 1], ["楠梓區", 7, [188, 189, 192, 193, 253, 355], 2], ["鳳山區", 7, [17, 155, 186, 190, 310, 311], 0], ["大寮區", 7, [8, 17, 117, 172, 185, 187, 190, 249], 0], ["大樹區", 7, [117, 121, 186, 188, 189, 190, 193, 198], 0], ["大社區", 7, [184, 187, 189, 193], 0], ["仁武區", 7, [184, 187, 188, 190, 311, 355], 0], ["鳥松區", 7, [185, 186, 187, 189, 311], 0], ["岡山區", 7, [192, 193, 194, 195, 196, 251, 252, 253], 0], ["橋頭區", 7, [184, 191, 193, 253], 0], ["燕巢區", 7, [184, 187, 188, 191, 192, 194, 198], 0], ["田寮區", 7, [191, 193, 195, 198, 203, 245, 246], 0], ["阿蓮區", 7, [191, 194, 196, 244, 245], 0], ["路竹區", 7, [191, 195, 197, 243, 244, 250, 251], 0], ["湖內區", 7, [196, 243, 250, 279], 0], ["旗山區", 7, [122, 187, 193, 194, 199, 202, 203], 0], ["美濃區", 7, [122, 124, 198, 200, 202], 0], ["六龜區", 7, [124, 131, 199, 201, 202, 204, 205], 0], ["甲仙區", 7, [200, 202, 205, 206, 241], 1], ["杉林區", 7, [198, 199, 200, 201, 203, 241], 0], ["內門區", 7, [194, 198, 202, 241, 242, 246], 0], ["茂林區", 7, [131, 132, 140, 200, 205, 271], 1], ["桃源區", 7, [87, 116, 200, 201, 204, 206, 271, 276], 1], ["那瑪夏區", 7, [115, 116, 201, 205, 241], 1], ["永和區", 17, [151, 296, 332, 333], 0], ["新店區", 17, [151, 209, 214, 294, 296, 300], 0], ["土城區", 17, [208, 294, 296, 297, 299], 0], ["蘆洲區", 17, [211, 303, 339], 0], ["五股區", 17, [210, 256, 258, 301, 302, 303, 339], 0], ["坪林區", 17, [156, 213, 214, 274, 300, 304], 1], ["平溪區", 17, [149, 212, 255, 300, 304, 306], 0], ["烏來區", 17, [27, 30, 208, 212, 265, 274, 294, 300], 1], ["豐原區", 11, [216, 217, 218, 219, 220, 329, 330], 0], ["東勢區", 11, [46, 51, 215, 217, 219, 220, 223], 1], ["后里區", 11, [51, 160, 215, 216, 218, 221], 0], ["神岡區", 11, [41, 215, 217, 221, 278, 330], 0], ["新社區", 11, [85, 215, 216, 220, 223, 329, 363], 1], ["石岡區", 11, [215, 216, 219], 1], ["外埔區", 11, [160, 217, 218, 259, 278], 0], ["大肚區", 11, [40, 56, 57, 59, 323, 326, 328], 0], ["和平區", 11, [30, 38, 46, 55, 85, 88, 157, 183, 216, 219], 1], ["新營區", 18, [225, 227, 229, 350, 351], 0], ["鹽水區", 18, [111, 224, 227, 229, 234], 0], ["白河區", 18, [13, 15, 115, 227, 351], 0], ["後壁區", 18, [15, 111, 112, 224, 225, 226, 351], 0], ["麻豆區", 18, [229, 231, 233, 234, 235, 238, 343], 0], ["下營區", 18, [224, 225, 228, 230, 231, 234, 350], 0], ["六甲區", 18, [229, 231, 232, 240, 350, 351], 0], ["官田區", 18, [228, 229, 230, 232, 343], 0], ["大內區", 18, [230, 231, 239, 240, 343, 344], 0], ["佳里區", 18, [228, 234, 235, 352, 353], 0], ["學甲區", 18, [111, 225, 228, 229, 233, 261, 353], 0], ["西港區", 18, [228, 233, 238, 262, 352], 0], ["新化區", 18, [237, 242, 244, 245, 246, 247, 344], 0], ["新市區", 18, [236, 238, 247, 262, 343, 344], 0], ["安定區", 18, [228, 235, 237, 262, 343], 0], ["玉井區", 18, [232, 240, 241, 242, 344], 0], ["楠西區", 18, [115, 230, 232, 239, 241, 351], 0], ["南化區", 18, [115, 201, 202, 203, 206, 239, 240, 242], 1], ["左鎮區", 18, [203, 236, 239, 241, 246, 344], 0], ["仁德區", 18, [196, 197, 244, 247, 279, 280], 0], ["歸仁區", 18, [195, 196, 236, 243, 245, 247], 0], ["關廟區", 18, [194, 195, 236, 244, 246], 0], ["龍崎區", 18, [194, 203, 236, 242, 245], 0], ["永康區", 18, [236, 237, 243, 244, 248, 262, 280], 0], ["北區", 18, [247, 262, 280, 282], 0], ["林園區", 7, [17, 172, 186], 2], ["茄萣區", 7, [196, 197, 251, 279], 2], ["永安區", 7, [191, 196, 250, 252], 2], ["彌陀區", 7, [191, 251, 253], 2], ["梓官區", 7, [184, 191, 192, 252], 2], ["淡水區", 17, [257, 258, 340], 2], ["瑞芳區", 17, [149, 213, 289, 290, 291, 304, 305], 2], ["林口區", 17, [211, 258, 263, 264, 302], 2], ["三芝區", 17, [254, 308, 309, 340], 2], ["八里區", 17, [211, 254, 256, 339, 340], 2], ["大甲區", 11, [160, 221, 260, 278], 2], ["大安區", 11, [259, 278], 2], ["北門區", 18, [111, 169, 234, 353], 2], ["安南區", 18, [235, 237, 238, 247, 248, 281, 282, 352], 2], ["蘆竹區", 19, [256, 264, 285, 286, 358], 2], ["龜山區", 19, [256, 263, 285, 295, 297, 301, 302], 0], ["復興區", 19, [30, 33, 38, 214, 283, 294], 1], ["東區", 20, [13, 14, 107, 113, 267], 0], ["西區", 20, [12, 13, 15, 107, 266], 0], ["達仁鄉", 0, [135, 136, 137, 177, 269, 356, 357], 1], ["大武鄉", 0, [268, 357], 2], ["關山鎮", 0, [138, 139, 180, 271], 0], ["海端鄉", 0, [138, 139, 140, 204, 205, 270, 276], 1], ["北區", 21, [158, 273, 359], 2], ["香山區", 21, [162, 272, 277, 359, 360], 2], ["礁溪鄉", 8, [20, 21, 27, 156, 212, 214], 0], ["玉里鎮", 14, [142, 143, 276, 318, 319], 1], ["卓溪鄉", 14, [87, 142, 143, 205, 271, 275, 364], 1], ["頭份市", 4, [9, 10, 53, 162, 273, 360], 0], ["清水區", 11, [42, 43, 218, 221, 259, 260], 2], ["南區", 18, [197, 243, 250, 280, 281, 282], 2], ["東區", 18, [243, 247, 248, 279, 282], 0], ["安平區", 18, [262, 279, 282, 347], 2], ["中西區", 18, [248, 262, 279, 280, 281], 0], ["大溪區", 19, [33, 265, 284, 294, 295, 366, 367], 0], ["八德區", 19, [283, 285, 295, 358, 366], 0], ["桃園區", 19, [263, 264, 284, 295, 358], 0], ["大園區", 19, [263, 313, 358], 2], ["楊梅區", 19, [32, 34, 312, 358, 366, 367], 0], ["七堵區", 15, [149, 293, 306, 307], 0], ["仁愛區", 15, [22, 149, 255, 290, 291, 292, 293], 0], ["信義區", 15, [255, 289, 291], 0], ["中正區", 15, [255, 289, 290, 292], 2], ["中山區", 15, [289, 291, 293], 2], ["安樂區", 15, [149, 288, 289, 292, 307], 0], ["三峽區", 17, [208, 209, 214, 265, 283, 295, 297], 1], ["鶯歌區", 17, [264, 283, 284, 285, 294, 297], 0], ["中和區", 17, [151, 207, 208, 209, 299, 332], 0], ["樹林區", 17, [209, 264, 294, 295, 299, 301], 0], ["深坑區", 17, [151, 300, 334], 0], ["板橋區", 17, [209, 296, 297, 301, 303, 332], 0], ["石碇區", 17, [151, 208, 212, 213, 214, 298, 306, 334], 1], ["新莊區", 17, [211, 264, 297, 299, 302, 303], 0], ["泰山區", 17, [211, 256, 264, 301], 0], ["三重區", 17, [210, 211, 299, 301, 332, 336, 339], 0], ["雙溪區", 17, [156, 212, 213, 255, 305], 0], ["貢寮區", 17, [156, 255, 304], 2], ["汐止區", 17, [149, 213, 288, 300, 307, 334, 338, 339], 0], ["萬里區", 17, [288, 293, 306, 308, 339], 2], ["金山區", 17, [257, 307, 309, 339, 340], 2], ["石門區", 17, [257, 308], 2], ["苓雅區", 7, [152, 153, 154, 155, 185, 311, 354], 0], ["三民區", 7, [152, 153, 154, 185, 189, 190, 310, 354, 355], 0], ["新屋區", 19, [34, 159, 287, 313, 358], 2], ["觀音區", 19, [286, 312, 358], 2], ["北竿鄉", 9, [22, 315], 2], ["東引鄉", 9, [314], 2], ["烈嶼鄉", 10, [347], 2], ["旗津區", 7, [17, 155, 354], 2], ["長濱鄉", 0, [0, 143, 275, 319], 2], ["豐濱鄉", 14, [141, 142, 182, 275, 318, 365], 2], ["霧峰區", 11, [62, 78, 85, 321, 323, 363], 0], ["大里區", 11, [320, 322, 323, 362, 363], 0], ["南區", 11, [321, 323, 325, 326, 362], 0], ["烏日區", 11, [56, 62, 222, 320, 321, 322, 326], 0], ["中區", 11, [325, 327, 362], 0], ["西區", 11, [322, 324, 326, 327, 328], 0], ["南屯區", 11, [222, 322, 323, 325, 328], 0], ["北區", 11, [324, 325, 328, 329, 362, 363], 0], ["西屯區", 11, [40, 41, 42, 222, 325, 326, 327, 329], 0], ["北屯區", 11, [41, 215, 219, 327, 328, 330, 363], 0], ["潭子區", 11, [41, 215, 218, 329], 0], ["信義區", 16, [150, 151, 334, 335], 0], ["萬華區", 16, [207, 296, 299, 303, 333, 336], 0], ["中正區", 16, [150, 151, 207, 332, 336, 337], 0], ["南港區", 16, [151, 298, 300, 306, 331, 335, 338], 0], ["松山區", 16, [150, 331, 334, 337, 338], 0], ["大同區", 16, [303, 332, 333, 337, 339], 0], ["中山區", 16, [150, 333, 335, 336, 338, 339], 0], ["內湖區", 16, [306, 334, 335, 337, 339], 0], ["士林區", 16, [210, 211, 258, 303, 306, 307, 308, 336, 337, 338, 340], 0], ["北投區", 16, [254, 257, 258, 308, 339], 0], ["花蓮市", 14, [181, 183, 342], 2], ["新城鄉", 14, [183, 341], 2], ["善化區", 18, [228, 231, 232, 237, 238, 344], 0], ["山上區", 18, [232, 236, 237, 239, 242, 343], 0], ["北斗鎮", 3, [5, 71, 75, 346], 0], ["田尾鄉", 3, [5, 6, 63, 68, 71, 345], 0], ["金城鎮", 10, [24, 25, 281, 316], 2], ["金沙鎮", 10, [349], 2], ["金湖鎮", 10, [24, 348], 2], ["柳營區", 18, [224, 229, 230, 351], 0], ["東山區", 18, [115, 224, 226, 227, 230, 240, 350], 0], ["七股區", 18, [233, 235, 262, 353], 2], ["將軍區", 18, [233, 234, 261, 352], 2], ["鼓山區", 7, [152, 155, 310, 311, 317, 355], 2], ["左營區", 7, [184, 189, 311, 354], 2], ["金峰鄉", 0, [132, 134, 135, 179, 268, 357], 1], ["太麻里鄉", 0, [178, 179, 268, 269, 356], 2], ["中壢區", 19, [263, 284, 285, 286, 287, 312, 313, 366], 0], ["東區", 21, [31, 158, 272, 273, 360], 0], ["寶山鄉", 5, [10, 31, 37, 273, 277, 359], 0], ["恆春鎮", 1, [174, 175], 2], ["東區", 11, [321, 322, 324, 327, 363], 0], ["太平區", 11, [85, 219, 320, 321, 327, 329, 362], 0], ["萬榮鄉", 14, [87, 88, 141, 142, 182, 183, 276, 365], 1], ["鳳林鎮", 14, [141, 182, 319, 364], 0], ["平鎮區", 19, [283, 284, 287, 358, 367], 0], ["龍潭區", 19, [32, 33, 283, 287, 366], 0]]};
const COUNTIES = MAP.counties;               // 22 names
const TOWNS = MAP.towns;                     // [name, countyIdx, [neighbors]]
const N = TOWNS.length;                      // 368
const MAX_HP = 100, CAPTURE_HP = 55;
const MAX_PLAYERS = 200;                     // small-scale cap; beyond = spectator
const MAX_SPECTATORS = 200;                  // spectator sockets are capped too (hard limit, no quota guessing)
const MAX_PER_IP = 5;                        // playing seats per IP; beyond = spectator
const MAX_PER_IP_TOTAL = 12;                 // all sockets per IP (players + spectators)
const MAX_MSG_PER_10S = 30;                  // per-session message cap (hit batches are 1/s legit)
const MAX_CLICKS_PER_SEC = 8;
const MAX_BATCH = 32;
const MIN_BATCH_MS = 900;
const PROTECTION_MS = 30000; // 易主保護 30 秒（單人/連線一致）
const SHOUT_COOLDOWN_MS = 60000;
const CONTRIB_CAP = 1000;
// 領地後期：核心/邊境/飛地、維護成本、放棄冷卻、聯盟、邀請結算
const TIER_HEAL = { core: 1.3, border: 0.8, exclave: 0.5 }; // 守軍回補倍率
const MAINT_FREE = 38;            // 每縣市免維護領地數（約本縣市規模）
const MAINT_PER_TOWN = 2;         // 超出每區每日維護金幣（縣市金庫付）
const ABANDON_COOLDOWN_MS = 3600e3;
const ALLY_VOTE_MS = 2 * 3600e3;  // 開戰時段投票期 2 小時（文件另定非開戰 12 小時）
const ALLY_MIN_MS = 48 * 3600e3;  // 聯盟最短維持
const ALLY_EXIT_CEASEFIRE_MS = 24 * 3600e3;
const ALLY_PROPOSE_COOLDOWN_MS = 24 * 3600e3;
const ALLY_EXIT_COOLDOWN_MS = 48 * 3600e3;
const INVITE_REWARD = { coins: 100, heal: 2, double: 1 };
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

// 真實天氣小影響：中央氣象署開放資料需 API key（2026-12-25 實測免 key 回 401），
// 改用免 key 的 Open-Meteo 現況資料，來源與更新時間隨資料下發，絕不編造。
// 雨天該區傷害與回補各降一成（係數 0.9 封頂）；陣風達颱風級（≥118km/h，
// 蒲福 12 級）該縣市停戰保護領地。官方颱風警報需氣象署 key，文件註明。
const WEATHER_SOURCE = "Open-Meteo（免 key 公開資料）";
const WEATHER_TTL_MS = 3600e3; // 伺服器每小時更新一次快取，不逐玩家打 API
const RAIN_FACTOR = 0.9;
const TYPHOON_GUST_KMH = 118;
// 22 縣市代表座標，順序同 COUNTIES
const COUNTY_GEO = [
  [22.75,121.15],[22.55,120.62],[23.71,120.43],[24.05,120.52],[24.49,120.82],
  [24.83,121.01],[23.46,120.57],[22.62,120.31],[24.70,121.74],[26.15,119.95],
  [24.44,118.38],[24.14,120.68],[23.57,119.58],[23.91,120.97],[23.99,121.60],
  [25.13,121.74],[25.03,121.56],[25.01,121.47],[22.99,120.21],[24.99,121.30],
  [23.48,120.45],[24.80,120.97],
];
function weatherLabel(code) {
  if (code === 0) return "晴";
  if (code <= 2) return "多雲";
  if (code === 3) return "陰";
  if (code === 45 || code === 48) return "霧";
  if (code >= 95) return "雷雨";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "雪";
  if (code >= 51) return "雨";
  return "多雲";
}
function isRainCode(code, precip) {
  return precip > 0 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
}

// 賽季定版：一季一個自然月（UTC+8 月初到月底），每週小結算，月底大結算+領地重置。
function seasonId(now) {
  const tpe = new Date(now + 8 * 3600e3);
  return tpe.getUTCFullYear() * 12 + tpe.getUTCMonth(); // e.g. 2026*12+11 = 2026-12
}
function seasonLabel(sid) {
  return Math.floor(sid / 12) + "-" + String((sid % 12) + 1).padStart(2, "0");
}
function seasonEndsAt(sid) {
  // Taipei midnight on the 1st of next month, as epoch ms.
  const y = Math.floor((sid + 1) / 12), m = (sid + 1) % 12;
  return Date.UTC(y, m, 1) - 8 * 3600e3;
}
function weekKey(now) {
  // Taipei ISO-ish week: Monday-anchored, key = Taipei date of that Monday.
  const tpe = new Date(now + 8 * 3600e3);
  const dow = (tpe.getUTCDay() + 6) % 7; // Mon=0
  const monday = new Date(Date.UTC(tpe.getUTCFullYear(), tpe.getUTCMonth(), tpe.getUTCDate() - dow));
  return monday.toISOString().slice(0, 10);
}
function weekEndsAt(now) {
  const monday = weekKey(now);
  return Date.parse(monday + "T00:00:00Z") - 8 * 3600e3 + 7 * 86400e3;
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

// 平衡倍率（單人 app.js 同規則）：奪回故土 1.5、瀕臨亡國（領地≤3）奪回自家
// 縣市 3、亡國 3、弱勢遞增、打大帝國（對方領地>60）1.5、自己領地>80 擴張
// 非故土 ×0.7。平衡倍率封頂 4.5（兵力/天氣/地形另計），不無限疊加。
export function balanceMult(territory, defenderTerritory, isHomeCounty) {
  let mult = 1; const reasons = [];
  if (territory === 0) { mult = Math.max(mult, 3); reasons.push("亡國反攻 3 倍"); }
  else if (isHomeCounty && territory <= 3) { mult = Math.max(mult, 3); reasons.push("瀕臨亡國，奪回自家縣市 3 倍"); }
  else if (isHomeCounty) { mult = Math.max(mult, 1.5); reasons.push("奪回故土 1.5 倍"); }
  if (territory > 0 && territory < 38 && !(isHomeCounty && territory <= 3)) {
    const weak = 1 + (38 - territory) / 38 * 0.5;
    if (weak > mult) { /* 弱勢與奪回取高，不疊加 */ }
    mult = Math.max(mult, weak); reasons.push("弱勢加成");
  }
  if (defenderTerritory > 60) { mult *= 1.5; reasons.push("對方領地過大，你打它 1.5 倍"); }
  if (territory > 80 && !isHomeCounty) { mult *= 0.7; reasons.push("我方領地過大，擴張傷害 ×0.7"); }
  return { mult: Math.min(4.5, mult), reasons };
}

// 社群護欄：暱稱/喊話/宣言共用。罵人、政治人物/口號、族群歧視、網址、
// 電話與長串數字一律擋。伺服器端判定，前端過濾只是即時提示。
const BLOCK_WORDS = [
  "幹你娘","幹你","靠北","靠腰","三小","白癡","白痴","智障","去死","王八蛋","賤人","婊子",
  "fuck","shit","bitch","asshole",
  "台獨","統一台灣","武統","共產黨","民進黨","國民黨","民眾黨","習近平","蔡英文","賴清德","柯文哲","韓國瑜",
  "番仔","外省豬","本省豬","支那","黑鬼","死外勞","原住民都","客家人都",
  "系統管理員","官方客服","管理員",
];
export function isCleanText(text) {
  const raw = String(text || "");
  const norm = raw.toLowerCase().replace(/[\s\-_.·・*＊]/g, "");
  if (BLOCK_WORDS.some(w => norm.includes(w))) return false;
  if (/https?:|www\.|\.com|\.tw|\.net|\.org|line\.me|t\.me\//i.test(raw)) return false;
  if (/09\d{8}/.test(norm) || /\d{8,}/.test(norm)) return false;
  return true;
}
const DECLARATION_MS = 10 * 60 * 1000; // 插旗宣言 10 分鐘自動消失
// 主戰每晚 21:00–21:45（台北）：21:00 開局、21:20 焦點、21:35 決戰、21:45 封盤。
// 非主戰時段伺服器拒絕攻擊/補血（白天試玩是前端沙盒，不改正式版圖）。
const BATTLE_START_MIN = 21 * 60, BATTLE_END_MIN = 21 * 60 + 45;
const SHOT_COOLDOWN_MS = 2000; // 冷卻重擊：每位玩家 2 秒一發，伺服器驗
const SHOT_CLICKS = 6; // 一發 = 舊版 6 下傷害，攻下一區時間同量級
// 焦點鄉鎮（真實交通樞紐）：台北車站中正區、台中高鐵烏日區、高雄左營區
const FOCUS_TOWNS = [291, 323, 355];
export function battlePhaseAt(now = Date.now()) {
  const tpe = new Date(now + 8 * 3600e3);
  const mins = tpe.getUTCHours() * 60 + tpe.getUTCMinutes();
  if (mins < BATTLE_START_MIN || mins >= BATTLE_END_MIN) return "hall";
  if (mins < BATTLE_START_MIN + 20) return "opening";
  if (mins < BATTLE_START_MIN + 35) return "focus";
  return "decisive";
}
export function focusTownAt(now = Date.now()) {
  if (battlePhaseAt(now) !== "focus") return -1;
  const tpe = new Date(now + 8 * 3600e3);
  const slot = Math.floor((tpe.getUTCMinutes() - 20) / 5); // 21:20/21:25/21:30
  const day = Math.floor(now / 86400e3);
  return FOCUS_TOWNS[(day + slot) % FOCUS_TOWNS.length];
}
const SCORE_INTERVAL_MS = 10 * 60 * 1000; // 區・時：每 10 分鐘累積一次領地數

// 《全台劃線：今晚就吵這題》每日一題，14 天固定題庫循環（避開政治族群題）。
export const DEBATE_TOPICS = [
  ["肉燥飯", "滷肉飯"], ["北部粽", "南部粽"], ["香菜加爆", "香菜滾開"],
  ["南部就是甜", "甜是剛好"], ["騎車 10 分鐘算近", "騎車 10 分鐘算遠"],
  ["豆花加花生", "豆花加珍珠"], ["夜市先吃鹹的", "夜市先吃甜的"],
  ["冬天穿短袖", "冬天包緊緊"], ["手搖飲全糖", "手搖飲無糖"],
  ["火鍋芋頭要煮爛", "火鍋芋頭不准下"], ["早餐吃飯糰", "早餐吃蛋餅"],
  ["下雨騎車", "下雨搭車"], ["鹹酥雞加九層塔", "鹹酥雞原味就好"],
  ["週末睡到自然醒", "週末早起出門玩"],
];
export function debateTopicAt(dateKey) {
  const day = Math.floor(Date.parse(dateKey + "T00:00:00Z") / 86400e3);
  const idx = ((day % 14) + 14) % 14;
  return { idx, a: DEBATE_TOPICS[idx][0], b: DEBATE_TOPICS[idx][1], cycle: Math.floor(day / 14) };
}
// 分層均等抽樣：先抽縣市（不照留言量），縣市內挑曝光最少的宣言；
// 第二句來自不同縣市、優先不同陣營。大縣市留言再多也不洗版。
export function pickDebatePair(decls, rng = Math.random) {
  const live = decls.filter(d => !d.hidden);
  if (live.length < 2) return null;
  const byCounty = new Map();
  live.forEach(d => {
    const c = TOWNS[d.town][1];
    if (!byCounty.has(c)) byCounty.set(c, []);
    byCounty.get(c).push(d);
  });
  const counties = [...byCounty.keys()];
  const pickFrom = (county, preferSide) => {
    let pool = byCounty.get(county);
    if (preferSide !== undefined) {
      const opp = pool.filter(d => d.side !== preferSide);
      if (opp.length) pool = opp;
    }
    const minExp = Math.min(...pool.map(d => d.exposures || 0));
    const least = pool.filter(d => (d.exposures || 0) === minExp);
    return least[Math.floor(rng() * least.length)];
  };
  const c1 = counties[Math.floor(rng() * counties.length)];
  const first = pickFrom(c1);
  const others = counties.filter(c => c !== c1);
  if (!others.length) return null;
  const c2 = others[Math.floor(rng() * others.length)];
  const second = pickFrom(c2, first.side);
  return [first, second];
}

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
        this.alliances = saved.alliances || []; this.proposals = saved.proposals || [];
        this.ceasefires = saved.ceasefires || []; this.treasury = saved.treasury || {};
        this.abandoned = saved.abandoned || {}; this.governors = saved.governors || {};
        this.inviteCodes = saved.inviteCodes || {};
        this.allyCooldownUntil = saved.allyCooldownUntil || {};
        this.lastMaintenance = saved.lastMaintenance || null;
        this.lastWeekly = saved.lastWeekly || null;
        // 區・時計分＋宣言：舊存檔缺欄位預設 0/空，不重複累積。
        this.scoreWeek = saved.scoreWeek || new Array(COUNTIES.length).fill(0);
        this.scoreSeason = saved.scoreSeason || new Array(COUNTIES.length).fill(0);
        this.scoreLastAt = saved.scoreLastAt || null;
        this.scoreWeekKey = saved.scoreWeekKey || null;
        this.declarations = saved.declarations || {};
        this.lastNight = saved.lastNight || null;
        this.reservations = saved.reservations || null;
        this.metrics = saved.metrics || { nights: {} };
        this.declarationWall = saved.declarationWall || [];
        this.debate = saved.debate || null;
      } else {
        // New season (or first run): settle previous season idempotently, reset map.
        let carried = {};
        if (saved && this.settledSeason !== saved.season) {
          // 賽季冠軍看區・時累積（舊存檔無分數才退回當下版圖）。
          const ranking = (saved.scoreSeason || []).some(v => v > 0)
            ? COUNTIES.map((name, i) => ({ county: name, towns: saved.owner.filter(o => o === i).length,
                score: saved.scoreSeason[i] || 0 })).sort((a, b) => b.score - a.score)
            : this.rankingOf(saved.owner);
          await this.state.storage.put("settled:" + saved.season, {
            season: saved.season, at: Date.now(), ranking,
          });
          // 賽季重置保留比例：稱號全保留、金幣留 50%、貢獻留 50%（軍階不歸零）、
          // 道具/外觀保留；領地重置、聯盟解散、邀請人數保留（里程碑不重刷）。
          const champ = ranking[0], second = ranking[1], third = ranking[2];
          for (const [tok, rec] of Object.entries(saved.players || {})) {
            const countyName = COUNTIES[TOWNS[rec.home][1]];
            rec.titles = rec.titles || [];
            if (countyName === champ.county) {
              rec.titles.push(seasonLabel(saved.season) + " 月霸主");
              rec.goldBorderSeason = sid; // 主城金邊掛一季
            } else if (second && countyName === second.county) rec.titles.push(seasonLabel(saved.season) + " 月亞軍");
            else if (third && countyName === third.county) rec.titles.push(seasonLabel(saved.season) + " 月季軍");
            rec.coins = Math.floor((rec.coins || 0) * 0.5);
            rec.contrib = Math.floor((rec.contrib || 0) * 0.5);
            rec.nightly = 0; rec.captures = {}; rec.season = sid;
            carried[tok] = rec;
          }
        }
        this.owner = TOWNS.map(t => t[1]);
        this.hp = TOWNS.map(() => MAX_HP);
        this.version = 0;
        this.players = carried; this.lossLog = [];
        this.alliances = []; this.proposals = []; this.ceasefires = [];
        this.treasury = {}; this.abandoned = {}; this.governors = {};
        this.inviteCodes = (saved && saved.inviteCodes) || {};
        this.allyCooldownUntil = {}; this.lastMaintenance = null; this.lastWeekly = null;
        this.scoreWeek = new Array(COUNTIES.length).fill(0);
        this.scoreSeason = new Array(COUNTIES.length).fill(0);
        this.scoreLastAt = null; this.scoreWeekKey = null;
        this.declarations = {};
        this.lastNight = null; this.reservations = null;
        this.metrics = { nights: {} }; this.declarationWall = [];
        this.debate = null;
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

  // 天氣快取：每小時向 Open-Meteo 抓一次 22 縣市現況，存 DO storage。
  async refreshWeather() {
    if (this.weatherOverride) { this.weather = this.weatherOverride; return this.weather; }
    const now = Date.now();
    if (!this.weather) {
      try { this.weather = await this.state.storage.get("weather"); } catch (e) { /* ignore */ }
    }
    if (this.weather && now - this.weather.at < WEATHER_TTL_MS) return this.weather;
    try {
      const lat = COUNTY_GEO.map(g => g[0]).join(",");
      const lon = COUNTY_GEO.map(g => g[1]).join(",");
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=weather_code,precipitation,wind_gusts_10m&timezone=Asia%2FTaipei`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error("weather http " + resp.status);
      const data = await resp.json();
      const list = Array.isArray(data) ? data : [data];
      const counties = COUNTIES.map((name, i) => {
        const cur = (list[i] && list[i].current) || {};
        const code = cur.weather_code ?? 3, precip = cur.precipitation ?? 0, gust = cur.wind_gusts_10m ?? 0;
        return { county: name, code, precip, gust: Math.round(gust),
          label: weatherLabel(code), rain: isRainCode(code, precip),
          typhoon: gust >= TYPHOON_GUST_KMH };
      });
      this.weather = { at: now, source: WEATHER_SOURCE, counties };
      await this.state.storage.put("weather", this.weather);
    } catch (e) {
      // 抓不到就沿用舊快取；完全沒有就回 null，前端明示暫無資料，不編造
      if (!this.weather) this.weather = null;
    }
    return this.weather;
  }
  countyWeather(idx) {
    if (!this.weather || !this.weather.counties) return null;
    return this.weather.counties[TOWNS[idx][1]] || null;
  }
  weatherFactor(idx) {
    const w = this.countyWeather(idx);
    return w && w.rain ? RAIN_FACTOR : 1; // 雨天傷害與回補各降一成，封頂一成
  }
  // 地形：0平原 1山區 2沿海（分類法見文件；山區回補+20%、沿海補給+10%，與天氣合併封頂±20%）
  terrainOf(idx) { return TOWNS[idx][3] || 0; }
  regenFactor(idx) {
    const t = [1, 1.2, 1.1][this.terrainOf(idx)];
    return Math.min(1.2, Math.max(0.8, this.weatherFactor(idx) * t));
  }
  typhoonCeasefire(idx) {
    const w = this.countyWeather(idx);
    return !!(w && w.typhoon);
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
      alliances: this.alliances, proposals: this.proposals, ceasefires: this.ceasefires,
      treasury: this.treasury, abandoned: this.abandoned, governors: this.governors,
      inviteCodes: this.inviteCodes, allyCooldownUntil: this.allyCooldownUntil,
      lastMaintenance: this.lastMaintenance, lastWeekly: this.lastWeekly,
      scoreWeek: this.scoreWeek, scoreSeason: this.scoreSeason,
      scoreLastAt: this.scoreLastAt, scoreWeekKey: this.scoreWeekKey,
      declarations: this.declarations,
      lastNight: this.lastNight, reservations: this.reservations,
      metrics: this.metrics, declarationWall: this.declarationWall,
      debate: this.debate,
    });
  }

  // 領地分層：主領地（最大連通塊，優先含本縣市原鄉鎮者）內無敵鄰=核心、有敵鄰=邊境；
  // 與主領地不相連=飛地（補給線中斷、回補減半）。
  tiersOf(faction) {
    const owned = [];
    for (let i = 0; i < N; i++) if (this.owner[i] === faction) owned.push(i);
    const ownedSet = new Set(owned);
    const seen = new Set(); let main = new Set();
    for (const start of owned) {
      if (seen.has(start)) continue;
      const comp = new Set([start]); const stack = [start]; seen.add(start);
      while (stack.length) {
        const cur = stack.pop();
        for (const j of TOWNS[cur][2]) if (ownedSet.has(j) && !seen.has(j)) {
          seen.add(j); comp.add(j); stack.push(j);
        }
      }
      const hasNative = [...comp].some(i => TOWNS[i][1] === faction);
      const mainNative = [...main].some(i => TOWNS[i][1] === faction);
      if (comp.size > main.size || (hasNative && !mainNative)) main = comp;
    }
    const tiers = {};
    for (const i of owned) {
      if (!main.has(i)) tiers[i] = "exclave";
      else tiers[i] = TOWNS[i][2].some(j => this.owner[j] !== faction) ? "border" : "core";
    }
    return tiers;
  }
  tierOf(idx) {
    const t = this.tiersOf(this.owner[idx]);
    return t[idx] || "border";
  }
  fullCountiesOf(faction) {
    // 郡縣治理：某縣市鄉鎮全被同一陣營拿下
    const full = [];
    for (let c = 0; c < COUNTIES.length; c++) {
      let all = true, any = false;
      for (let i = 0; i < N; i++) if (TOWNS[i][1] === c) {
        any = true;
        if (this.owner[i] !== faction) { all = false; break; }
      }
      if (any && all) full.push(c);
    }
    return full;
  }
  maintenanceCost(faction) {
    const territory = this.owner.filter(o => o === faction).length;
    const over = Math.max(0, territory - MAINT_FREE);
    // 山區維護較貴：每座山區領地每日+1（上限不超過超額領地數）
    let mountain = 0;
    for (let i = 0; i < N; i++) if (this.owner[i] === faction && this.terrainOf(i) === 1) mountain++;
    return over * MAINT_PER_TOWN + Math.min(over, mountain);
  }
  countyPanel(faction) {
    const tiers = this.tiersOf(faction);
    const counts = { core: 0, border: 0, exclave: 0 };
    Object.values(tiers).forEach(t => counts[t]++);
    return {
      county: COUNTIES[faction],
      territory: counts.core + counts.border + counts.exclave,
      ...counts,
      treasury: this.treasury[faction] || 0,
      dailyCost: this.maintenanceCost(faction),
      fullCounties: this.fullCountiesOf(faction).map(c => COUNTIES[c]),
      allies: this.alliesOf(faction).map(c => COUNTIES[c]),
    };
  }
  alliesOf(faction) {
    const a = (this.alliances || []).find(x => x.members.includes(faction));
    return a ? a.members.filter(m => m !== faction) : [];
  }
  isAlly(a, b) { return a !== b && this.alliesOf(a).includes(b); }
  ceasefireBetween(a, b, now) {
    if (this.isAlly(a, b)) return "ally";
    if ((this.proposals || []).some(p => p.status === "voting" &&
        ((p.from === a && p.to === b) || (p.from === b && p.to === a)))) return "voting";
    if ((this.ceasefires || []).some(c => c.until > now &&
        ((c.a === a && c.b === b) || (c.a === b && c.b === a)))) return "buffer";
    return null;
  }
  allyState() {
    return {
      alliances: (this.alliances || []).map(a => ({
        members: a.members.map(m => COUNTIES[m]), since: a.since })),
      proposals: (this.proposals || []).filter(p => p.status === "voting").map(p => ({
        id: p.id, kind: p.kind, from: COUNTIES[p.from], to: COUNTIES[p.to],
        endsAt: p.endsAt,
        votes: this.voteCounts(p),
      })),
    };
  }
  eligibleVoters(county) {
    return Object.entries(this.players).filter(([, r]) =>
      r.season === this.season && TOWNS[r.home][1] === county &&
      ((r.battleDays || []).length > 0 || (r.contrib || 0) > 0));
  }
  voteCounts(p) {
    const count = county => {
      let yes = 0, no = 0;
      for (const [tok, v] of Object.entries(p.votes)) {
        const r = this.players[tok];
        if (!r || TOWNS[r.home][1] !== county) continue;
        if (v) yes++; else no++;
      }
      const eligible = this.eligibleVoters(county).length;
      return { yes, no, eligible, turnoutMin: Math.max(5, Math.ceil(eligible * 0.2)) };
    };
    return p.kind === "exit" ? { from: count(p.from) } : { from: count(p.from), to: count(p.to) };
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
    // 飛地補給線中斷：回補減半；核心回補較快（TIER_HEAL）。
    const tierCache = {};
    for (let i = 0; i < N; i++) {
      if (this.hp[i] >= MAX_HP) continue;
      const idle = now - (this.lastHitAt[i] || 0);
      if (this.lastHitAt[i] && idle > 60000) {
        const f = this.owner[i];
        tierCache[f] ??= this.tiersOf(f);
        const factor = TIER_HEAL[tierCache[f][i] || "border"] * this.regenFactor(i); // 地形+天氣回補
        this.hp[i] = Math.min(MAX_HP, this.hp[i] + (idle - 60000) / 1000 * factor);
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

  // 區・時 lazy accrual：事件/snapshot/結算時依經過的 10 分鐘區間補算，
  // 不設定時器喚醒 DO（休眠不破壞）。版圖以補算當下為準；攻下前先補算，
  // 所以閒置期間版圖不變時完全正確。冪等：scoreLastAt 只往前推。
  accrueScores(now = Date.now()) {
    if (!this.scoreWeek) this.scoreWeek = new Array(COUNTIES.length).fill(0);
    if (!this.scoreSeason) this.scoreSeason = new Array(COUNTIES.length).fill(0);
    if (!this.scoreLastAt) {
      this.scoreLastAt = Math.floor(now / SCORE_INTERVAL_MS) * SCORE_INTERVAL_MS;
      this.scoreWeekKey = weekKey(now);
      return 0;
    }
    let intervals = Math.floor((now - this.scoreLastAt) / SCORE_INTERVAL_MS);
    if (intervals <= 0) return 0;
    intervals = Math.min(intervals, 10000); // 防異常時鐘跳躍灌分
    const counts = new Array(COUNTIES.length).fill(0);
    this.owner.forEach(o => counts[o]++);
    for (let k = 0; k < intervals; k++) {
      const at = this.scoreLastAt + k * SCORE_INTERVAL_MS;
      const wk = weekKey(at);
      if (this.scoreWeekKey && wk !== this.scoreWeekKey)
        this.scoreWeek = new Array(COUNTIES.length).fill(0);
      this.scoreWeekKey = wk;
      for (let c = 0; c < COUNTIES.length; c++) {
        this.scoreWeek[c] += counts[c];
        this.scoreSeason[c] += counts[c];
      }
    }
    this.scoreLastAt += intervals * SCORE_INTERVAL_MS;
    return intervals;
  }
  scoreRanking() {
    const counts = new Array(COUNTIES.length).fill(0);
    this.owner.forEach(o => counts[o]++);
    return COUNTIES.map((name, i) => ({ county: i, name, towns: counts[i],
      weekScore: (this.scoreWeek || [])[i] || 0,
      seasonScore: (this.scoreSeason || [])[i] || 0 }))
      .sort((a, b) => b.seasonScore - a.seasonScore || b.towns - a.towns);
  }
  liveDeclarations(now = Date.now()) {
    const out = [];
    for (const [idx, d] of Object.entries(this.declarations || {})) {
      if (d.expiresAt <= now) { delete this.declarations[idx]; continue; }
      if (d.hidden) continue;
      out.push({ idx: +idx, text: d.text, by: d.by, faction: d.faction,
                 expiresAt: d.expiresAt, reports: (d.reports || []).length });
    }
    return out;
  }

  battlePhase(now = Date.now()) {
    if (this.battleOverride === true) return "opening";
    if (this.battleOverride === false) return "hall";
    return battlePhaseAt(now);
  }
  metricNight(dateKey) {
    this.metrics = this.metrics || { nights: {} };
    const n = this.metrics.nights[dateKey] ||
      (this.metrics.nights[dateKey] = { players: [], cards: 0, cardUsers: [], shares: 0, shareUsers: [] });
    // 只留最近 14 晚聚合
    const keys = Object.keys(this.metrics.nights).sort();
    while (keys.length > 14) delete this.metrics.nights[keys.shift()];
    return n;
  }
  metricsSummary() {
    const nights = (this.metrics && this.metrics.nights) || {};
    const keys = Object.keys(nights).sort().slice(-7);
    return keys.map(k => {
      const n = nights[k];
      const prev = nights[keys[keys.indexOf(k) - 1]];
      const returned = prev && prev.players.length
        ? n.players.filter(t => prev.players.includes(t)).length : null;
      return { date: k, players: n.players.length,
        debatePlayers: (n.debatePlayers || []).length, cards: n.cards,
        shares: n.shares, shareUsers: n.shareUsers.length,
        returnRate: returned === null ? null
          : Math.round(returned / Math.max(1, prev.players.length) * 100) };
    });
  }
  reservationState(sess) {
    const today = taipeiDate();
    if (!this.reservations || this.reservations.date !== today)
      this.reservations = { date: today, tokens: [], ips: [] };
    return { date: today, count: this.reservations.tokens.length,
      mine: sess ? this.reservations.tokens.includes(sess.token) : false };
  }

  debateToday() {
    const today = taipeiDate();
    if (!this.debate || this.debate.date !== today) {
      const golden = this.debate
        ? [...this.debate.decls].filter(d => !d.hidden)
            .sort((a, b) => (b.wins || 0) - (a.wins || 0)).slice(0, 5)
            .map(d => ({ town: TOWNS[d.town][0], county: COUNTIES[TOWNS[d.town][1]],
              side: d.side, text: d.text, wins: d.wins || 0, date: this.debate.date }))
        : (this.debateGolden || []);
      this.debateGolden = golden;
      this.debate = { date: today, decls: [], issued: {}, voted: {},
        declRate: {}, voteRate: {}, nextId: 1 };
      this.persist();
    }
    return this.debate;
  }
  debateState() {
    const d = this.debateToday();
    const topic = debateTopicAt(d.date);
    const towns = {};
    d.decls.filter(x => !x.hidden).forEach(x => {
      const t = towns[x.town] || (towns[x.town] = { a: 0, b: 0, top: null });
      // 翻色規則：站隊人數 + 勝場加權（勝句幫自己鄉鎮加權 0.5/勝）
      t[x.side === 0 ? "a" : "b"] += 1 + (x.wins || 0) * 0.5;
      if (!t.top || (x.wins || 0) > (t.top.wins || 0))
        t.top = { text: x.text, side: x.side, wins: x.wins || 0 };
    });
    return { date: d.date, topic, towns,
      counts: [d.decls.filter(x => !x.hidden && x.side === 0).length,
               d.decls.filter(x => !x.hidden && x.side === 1).length],
      golden: this.debateGolden || [],
      topToday: [...d.decls].filter(x => !x.hidden)
        .sort((a, b) => (b.wins || 0) - (a.wins || 0)).slice(0, 5)
        .map(x => ({ town: TOWNS[x.town][0], county: COUNTIES[TOWNS[x.town][1]],
          side: x.side, text: x.text, wins: x.wins || 0 })) };
  }
  async handleDebate(request, url) {
    const json = (obj, status = 200) => new Response(JSON.stringify(obj),
      { status, headers: { "Content-Type": "application/json", ...CORS } });
    const d = this.debateToday();
    const ipHash = url.searchParams.get("iph") || "unknown";
    if (url.pathname === "/debate/state") return json(this.debateState());
    if (url.pathname === "/debate/pair") {
      const token = (url.searchParams.get("token") || "").slice(0, 64);
      if (!token) return json({ error: "token" }, 400);
      const pair = pickDebatePair(d.decls);
      if (!pair) return json({ pair: null, reason: "not-enough" });
      pair.forEach(x => x.exposures = (x.exposures || 0) + 1);
      const pairId = pair.map(x => x.id).sort((a, b) => a - b).join("-") +
        ":" + Math.random().toString(36).slice(2, 8);
      d.issued[pairId] = { token, ids: pair.map(x => x.id), at: Date.now() };
      // 清過期配對
      for (const [k, v] of Object.entries(d.issued))
        if (Date.now() - v.at > 3600e3) delete d.issued[k];
      this.persist();
      return json({ pairId, pair: pair.map(x => ({
        id: x.id, town: TOWNS[x.town][0], county: COUNTIES[TOWNS[x.town][1]],
        side: x.side, text: x.text })) });
    }
    if (request.method !== "POST") return json({ error: "method" }, 405);
    let body = {};
    try { body = await request.json(); } catch (e) { /* empty */ }
    const token = String(body.token || "").slice(0, 64);
    if (!token) return json({ error: "token" }, 400);
    if (url.pathname === "/debate/declare") {
      const town = body.town | 0, side = body.side === 1 ? 1 : 0;
      const text = String(body.text || "").trim().slice(0, 15);
      if (town < 0 || town >= N || !text) return json({ error: "bad" }, 400);
      if (!isCleanText(text)) return json({ error: "bad-words" }, 400);
      d.declRate[token] = (d.declRate[token] || 0) + 1;
      d.declRate["ip:" + ipHash] = (d.declRate["ip:" + ipHash] || 0) + 1;
      if (d.declRate[token] > 5 || d.declRate["ip:" + ipHash] > 10)
        return json({ error: "rate-limit" }, 429);
      // 一人一天一句，可改（舊的移除）
      d.decls = d.decls.filter(x => x.token !== token);
      const decl = { id: d.nextId++, town, side, text, token, ipHash,
        wins: 0, losses: 0, exposures: 0, reports: [], hidden: false, at: Date.now() };
      d.decls.push(decl);
      const night = this.metricNight(taipeiDate());
      night.debatePlayers = night.debatePlayers || [];
      if (!night.debatePlayers.includes(token)) night.debatePlayers.push(token);
      this.persist();
      return json({ ok: true, id: decl.id, state: this.debateState() });
    }
    if (url.pathname === "/debate/vote") {
      const issued = d.issued[body.pairId];
      if (!issued || issued.token !== token) return json({ error: "bad-pair" }, 400);
      if (d.voted[body.pairId]) return json({ error: "already-voted" }, 409);
      const winnerId = body.winnerId | 0;
      if (!issued.ids.includes(winnerId)) return json({ error: "bad-winner" }, 400);
      d.voteRate[token] = (d.voteRate[token] || 0) + 1;
      d.voteRate["ip:" + ipHash] = (d.voteRate["ip:" + ipHash] || 0) + 1;
      if (d.voteRate[token] > 50 || d.voteRate["ip:" + ipHash] > 100)
        return json({ error: "rate-limit" }, 429);
      d.voted[body.pairId] = token;
      issued.ids.forEach(id => {
        const decl = d.decls.find(x => x.id === id);
        if (decl) { if (id === winnerId) decl.wins++; else decl.losses++; }
      });
      this.persist();
      return json({ ok: true, state: this.debateState() });
    }
    if (url.pathname === "/debate/report") {
      const decl = d.decls.find(x => x.id === (body.id | 0));
      if (!decl || decl.hidden) return json({ ok: true, hidden: true });
      decl.reports = decl.reports || [];
      if (!decl.reports.includes(token)) decl.reports.push(token);
      if (decl.reports.length >= 3) decl.hidden = true;
      this.persist();
      return json({ ok: true, reports: decl.reports.length, hidden: decl.hidden });
    }
    return json({ error: "not-found" }, 404);
  }

  snapshotFor(sess) {
    this.accrueScores();
    this.settleNightly();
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
             invites: (this.players[sess.token] || {}).invites || 0,
             awards: (this.players[sess.token] || {}).awards || {},
             goldBorder: (this.players[sess.token] || {}).goldBorderSeason === this.season,
             troops: this.players[sess.token] ? this.regenTroops(this.players[sess.token]) : 0,
             troopCap: rankOf(this.players[sess.token] || {}).troops },
      ranking: this.rankingOf(this.owner).slice(0, 5),
      scores: this.scoreRanking(),
      declarations: this.liveDeclarations(),
      battle: { phase: this.battlePhase(), focusIdx: focusTownAt(),
        focusTown: focusTownAt() >= 0 ? TOWNS[focusTownAt()][0] : null,
        startMin: BATTLE_START_MIN, endMin: BATTLE_END_MIN },
      lastNight: this.lastNight,
      declarationWall: this.declarationWall || [],
      reservations: this.reservationState(sess),
      metrics: this.metricsSummary(),
      countyPanel: this.countyPanel(sess.faction),
      protected: this.protectedUntil
        .map((until, idx) => ({ idx, until })).filter(p => p.until > Date.now()),
      seasonLabel: seasonLabel(this.season),
      seasonEndsAt: seasonEndsAt(this.season),
      weeklyEndsAt: weekEndsAt(Date.now()),
      ally: this.allyState(),
      weather: this.weather ? {
        at: this.weather.at, source: this.weather.source,
        mine: this.weather.counties[sess.faction] || null,
        all: this.weather.counties,
      } : null,
      serverTime: Date.now(),
    };
  }

  async fetch(request) {
    await this.load();
    await this.refreshWeather();
    this.settleNightly();
    const url = new URL(request.url);
    if (url.pathname.startsWith("/debate/")) return this.handleDebate(request, url);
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
    if (!isCleanText(name)) name = "守護者"; // 暱稱護欄：伺服器端擋，不只前端
    if (!token) return new Response("token required", { status: 400, headers: CORS });
    const ipHash = url.searchParams.get("iph") || hashStr(request.headers.get("cf-connecting-ip") || "unknown");

    // Same token: kick old connection (one person, one seat).
    for (const [ws, s] of this.sessions) {
      if (s.token === token) { try { ws.close(4001, "replaced"); } catch {} this.sessions.delete(ws); }
    }
    const playerCount = [...this.sessions.values()].filter(s => !s.spectator).length;
    const spectatorCount = [...this.sessions.values()].filter(s => s.spectator).length;
    const ipCount = [...this.sessions.values()].filter(s => s.ipHash === ipHash && !s.spectator).length;
    const ipTotal = [...this.sessions.values()].filter(s => s.ipHash === ipHash).length;
    const spectator = playerCount >= MAX_PLAYERS || ipCount >= MAX_PER_IP;
    // Hard caps (free-tier protection without guessing quota %): full house
    // or one IP flooding sockets gets a clean 503/429, never a silent queue.
    if (spectator && spectatorCount >= MAX_SPECTATORS)
      return new Response("room full", { status: 503, headers: CORS });
    if (ipTotal >= MAX_PER_IP_TOTAL)
      return new Response("too many connections from this IP", { status: 429, headers: CORS });

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const sess = {
      token, name, home, faction: TOWNS[home][1], ipHash, spectator,
      lastSeq: 0, lastBatchAt: 0, clicks: [], shoutAt: 0, msgTimes: [],
    };
    // Season hometown lock: first home this season wins.
    const rec = this.players[token];
    if (rec) { rec.coins ??= 50; rec.exp ??= 0; rec.titles ??= []; rec.items ??= { heal: 1, double: 0 }; rec.cosmetics ??= []; rec.nightly ??= 0; rec.battleDays ??= []; rec.troops ??= 50; rec.troopsAt ??= Date.now(); rec.invites ??= 0; rec.awards ??= {}; rec.captures ??= {}; }
    if (rec && rec.season === this.season && rec.home !== home) {
      sess.home = rec.home; sess.faction = TOWNS[rec.home][1];
    } else if (!rec || rec.season !== this.season) {
      this.players[token] = { name, home, season: this.season, contrib: 0, captures: {}, coins: 50, exp: 0, titles: [], items: { heal: 1, double: 0 }, cosmetics: [], nightly: 0, lastNightly: null, battleDays: [], troops: 50, troopsAt: Date.now(), invites: 0, awards: {} };
    } else {
      rec.name = name;
    }
    // 邀請落地：帶 inv 參數進站先登記待結算，完成第一場才發獎（防自邀在結算時驗）
    const invCode = (url.searchParams.get("inv") || "").slice(0, 32);
    const myRec = this.players[token];
    if (invCode && myRec && !myRec.invitedBy && !myRec.inviteSettled) {
      const inviterTok = this.inviteCodes[invCode];
      if (inviterTok && inviterTok !== token) myRec.pendingInvite = invCode;
    }
    if (myRec) myRec.ipHash = ipHash;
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
      s = { ...a, lastSeq: 0, lastBatchAt: 0, clicks: [], shoutAt: 0, msgTimes: [] };
      this.sessions.set(ws, s);
    }
    return s;
  }

  async webSocketMessage(ws, raw) {
    await this.load();
    this.msgCount++;
    const sess = this.sessionOf(ws);
    // Generic per-session flood cap: non-hit handlers persist to storage,
    // so unbounded buy/vote/deposit spam must not become storage writes.
    const nowMs = Date.now();
    sess.msgTimes = (sess.msgTimes || []).filter(t => nowMs - t < 10000);
    if (sess.msgTimes.length >= MAX_MSG_PER_10S) {
      ws.send(JSON.stringify({ type: "reject", reason: "msg-rate-limit" }));
      return;
    }
    sess.msgTimes.push(nowMs);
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
    else if (msg.type === "deposit") this.handleDeposit(ws, sess, msg);
    else if (msg.type === "abandon") this.handleAbandon(ws, sess, msg);
    else if (msg.type === "governor") this.handleGovernor(ws, sess, msg);
    else if (msg.type === "ally-propose") this.handleAllyPropose(ws, sess, msg);
    else if (msg.type === "ally-vote") this.handleAllyVote(ws, sess, msg);
    else if (msg.type === "ally-exit") this.handleAllyExit(ws, sess, msg);
    else if (msg.type === "reserve") this.handleReserve(ws, sess);
    else if (msg.type === "card") this.handleCard(ws, sess, msg);
    else if (msg.type === "declare") this.handleDeclare(ws, sess, msg);
    else if (msg.type === "report-declaration") this.handleReportDeclaration(ws, sess, msg);
    else if (msg.type === "invite-register") this.handleInviteRegister(ws, sess, msg);
    else if (msg.type === "invite-claim") this.handleInviteClaim(ws, sess, msg);
  }

  handleHit(ws, sess, msg) {
    const now = Date.now();
    const idx = msg.idx | 0;
    const count = msg.count | 0;
    const seq = msg.seq | 0;
    const reject = reason => ws.send(JSON.stringify({ type: "reject", reason, seq }));
    if (idx < 0 || idx >= N || count < 1) return reject("bad-target");
    if (seq <= sess.lastSeq) return reject("replay");
    // 非主戰時段不改正式版圖（白天試玩走前端沙盒）
    if (this.battlePhase(now) === "hall") return reject("off-hours");
    // 冷卻重擊：每位玩家 2 秒一發，伺服器驗（腳本連送直接擋）
    this.lastShotAt = this.lastShotAt || {};
    const sinceShot = now - (this.lastShotAt[sess.token] || 0);
    if (sinceShot < SHOT_COOLDOWN_MS)
      return ws.send(JSON.stringify({ type: "reject", reason: "cooldown", seq,
        retryAfterMs: SHOT_COOLDOWN_MS - sinceShot }));
    this.lastShotAt[sess.token] = now;
    sess.lastSeq = seq;
    sess.lastBatchAt = now;
    const clicks = SHOT_CLICKS; // 一發固定傷害，count 不再放大
    const night = this.metricNight(taipeiDate());
    if (!night.players.includes(sess.token)) night.players.push(sess.token);

    const faction = sess.faction;
    const rec = this.players[sess.token];
    const territory = this.owner.filter(o => o === faction).length;

    if (this.owner[idx] === faction) {
      // Heal own town（雨天回補降一成）。
      const heal = BASE_DMG * clicks * (idx === sess.home ? 1.5 : 1) * this.regenFactor(idx);
      const before = this.hp[idx];
      this.hp[idx] = Math.min(MAX_HP, this.hp[idx] + heal);
      if (this.hp[idx] > before && rec && rec.contrib < CONTRIB_CAP) { rec.contrib += 1; rec.nightly = (rec.nightly||0)+1; rec.weekly = (rec.weekly||0)+1; }
      // 守家判定：鄉鎮正被打（10 秒內挨打）且血量危急時補血，計一次守家
      if (rec && before < 45 && now - (this.lastHitAt[idx] || 0) < 10000 && this.hp[idx] > before) {
        rec.nightlyDefend = (rec.nightlyDefend || 0) + 1;
      }
      this.dirty.add(idx); this.version++;
      this.scheduleBroadcast();
      return;
    }
    // Attack: must border own territory (or be adjacent to home when亡國).
    const borders = TOWNS[idx][2].some(j => this.owner[j] === faction);
    const exile = territory === 0 && (idx === sess.home || TOWNS[idx][2].includes(sess.home));
    if (!borders && !exile) return reject("not-adjacent");
    if (this.typhoonCeasefire(idx)) return reject("typhoon-ceasefire"); // 颱風級強風縣市停戰，領地不掉
    if (now < this.protectedUntil[idx]) return reject("protected");
    const cf = this.ceasefireBetween(faction, this.owner[idx], now);
    if (cf) return reject(cf === "ally" ? "ally" : "ceasefire");
    const ab = (this.abandoned || {})[idx];
    if (ab && ab.by === faction && ab.until > now) return reject("abandon-cooldown");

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
    const govTok = (this.governors || {})[idx];
    const govOnline = govTok && [...this.sessions.values()].some(x => x.token === govTok && !x.spectator);
    const tierFactor = TIER_HEAL[this.tierOf(idx)];
    const fullBonus = this.fullCountiesOf(defender).includes(TOWNS[idx][1]) ? 1.1 : 1;
    const healRate = (20 * Math.max(0, 1 - defendersOnline / 20) + Math.min(10, garrison / 50)
      + (govOnline ? 5 : 0))
      * Math.max(0.55, Math.min(1.15, 38 / Math.max(1, defTerritory))) * fatigue
      * tierFactor * fullBonus * this.regenFactor(idx); // 雨天-10%、山區+20%、沿海+10%，封頂±20%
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
    const terrainAtk = (this.terrainOf(idx) === 1 && this.terrainOf(sess.home) === 0) ? 0.9 : 1; // 平原打進山區-10%
    const envF = Math.max(0.8, this.weatherFactor(idx) * terrainAtk); // 環境影響封頂-20%
    const bal = balanceMult(territory, defTerritory, TOWNS[idx][1] === faction);
    let mult = (typeof troopBonus === "number" ? troopBonus : 1) * envF * bal.mult;
    this.hp[idx] -= BASE_DMG * clicks * mult;
    // Offline hometown shield: faction with zero real players online cannot
    // lose a registered player's hometown (border towns can still fall).
    const isSomeonesHome = Object.values(this.players).some(p => p.home === idx && p.season === this.season);
    if (isSomeonesHome && defendersOnline === 0 && this.hp[idx] < 1) this.hp[idx] = 1;
    this.dirty.add(idx); this.version++;

    if (this.hp[idx] <= 0) {
      this.accrueScores(now); // 版圖改變前先補算區・時
      const from = this.owner[idx];
      this.owner[idx] = faction;
      this.hp[idx] = CAPTURE_HP;
      this.protectedUntil[idx] = now + PROTECTION_MS;
      this.attackSince[idx] = 0;
      if (rec && rec.contrib < CONTRIB_CAP) {
        const n = (rec.captures[idx] || 0) + 1;
        rec.captures[idx] = n;
        const gain = Math.round(10 * Math.pow(0.5, n - 1));
        rec.contrib += gain; rec.nightly = (rec.nightly||0) + gain; rec.weekly = (rec.weekly||0) + gain;
        rec.coins = (rec.coins||0) + [18, 9, 14][this.terrainOf(idx)]; // 平原攻下金幣多、山區少
        rec.exp = (rec.exp||0) + 20;
        // 補給空投掉落：沿海25%、其他10%
        if (Math.random() < (this.terrainOf(idx) === 2 ? 0.25 : 0.10)) {
          if (Math.random() < 0.5) { rec.items = rec.items || { heal: 0, double: 0 }; rec.items.heal = Math.min(5, (rec.items.heal||0) + 1); }
          else rec.coins += 20;
          this.events.push({ kind: "drop", idx, town: TOWNS[idx][0], by: sess.name, at: now });
        }
        rec.nightlyCaptures = (rec.nightlyCaptures || 0) + 1;
        // 攻城稅：每攻下一區 2 金幣入縣市金庫，付領地維護
        this.treasury[faction] = (this.treasury[faction] || 0) + 2;
        // 搶回獎：奪回本縣市原鄉鎮
        if (TOWNS[idx][1] === faction) {
          rec.awards = rec.awards || {};
          rec.awards.reclaim = (rec.awards.reclaim || 0) + 1;
          rec.coins += 30;
          this.events.push({ kind: "reclaim", idx, town: TOWNS[idx][0], by: sess.name, at: now });
        }
        // 郡縣治理：攻下整縣市給治理稱號
        if (this.fullCountiesOf(faction).includes(TOWNS[idx][1])) {
          const title = COUNTIES[TOWNS[idx][1]] + "治理者";
          if (!rec.titles.includes(title)) rec.titles.push(title);
          this.events.push({ kind: "full-county", county: COUNTIES[TOWNS[idx][1]],
            to: COUNTIES[faction], by: sess.name, at: now });
        }
        this.settleInvite(sess, rec);
      }
      if (idx === focusTownAt(now) && rec) {
        rec.contrib += 20; rec.nightly = (rec.nightly || 0) + 20;
        rec.weekly = (rec.weekly || 0) + 20; rec.coins = (rec.coins || 0) + 30;
        this.events.push({ kind: "focus-capture", idx, town: TOWNS[idx][0],
          by: sess.name, to: COUNTIES[faction], at: now });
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


  // ---- 領地後期：金庫/放棄/守將 ----
  handleDeposit(ws, sess, msg) {
    const rec = this.players[sess.token];
    const amount = Math.max(0, Math.min(10000, msg.amount | 0));
    if (!rec || amount < 1) return ws.send(JSON.stringify({ type: "reject", reason: "bad-amount" }));
    if ((rec.coins || 0) < amount) return ws.send(JSON.stringify({ type: "reject", reason: "no-coins" }));
    rec.coins -= amount;
    this.treasury[sess.faction] = (this.treasury[sess.faction] || 0) + amount;
    this.persist();
    ws.send(JSON.stringify({ type: "deposited", amount, coins: rec.coins,
      countyPanel: this.countyPanel(sess.faction) }));
  }

  handleAbandon(ws, sess, msg) {
    const idx = msg.idx | 0;
    const now = Date.now();
    const reject = reason => ws.send(JSON.stringify({ type: "reject", reason }));
    if (idx < 0 || idx >= N || this.owner[idx] !== sess.faction) return reject("not-yours");
    const tier = this.tierOf(idx);
    if (tier === "core") return reject("core-town"); // 核心區不可放棄，收縮防線只放邊境/飛地
    if (Object.values(this.players).some(r => r.home === idx && r.season === this.season))
      return reject("someones-home");
    const from = this.owner[idx];
    this.owner[idx] = TOWNS[idx][1]; // 歸還原縣市
    this.hp[idx] = CAPTURE_HP;
    this.abandoned[idx] = { by: from, until: now + ABANDON_COOLDOWN_MS };
    delete this.governors[idx];
    this.dirty.add(idx); this.version++;
    this.events.push({ kind: "abandon", idx, town: TOWNS[idx][0],
      from: COUNTIES[from], to: COUNTIES[this.owner[idx]], by: sess.name, at: now });
    this.persist();
    ws.send(JSON.stringify({ type: "abandoned", idx, town: TOWNS[idx][0],
      cooldownMs: ABANDON_COOLDOWN_MS, countyPanel: this.countyPanel(sess.faction) }));
    this.scheduleBroadcast();
  }

  handleGovernor(ws, sess, msg) {
    const idx = msg.idx | 0;
    const rec = this.players[sess.token];
    const reject = reason => ws.send(JSON.stringify({ type: "reject", reason }));
    if (!rec || idx < 0 || idx >= N || this.owner[idx] !== sess.faction) return reject("not-yours");
    if (rankOf(rec).troops < 350) return reject("rank-too-low"); // 連長以上才能任守將
    this.governors[idx] = sess.token;
    this.persist();
    ws.send(JSON.stringify({ type: "governor-ok", idx, town: TOWNS[idx][0],
      note: "你守這區時守軍回補 +5/秒" }));
    this.events.push({ kind: "governor", idx, town: TOWNS[idx][0], by: sess.name, at: Date.now() });
    this.scheduleBroadcast();
  }

  // ---- 聯盟投票伺服器結算 ----
  handleAllyPropose(ws, sess, msg) {
    const now = Date.now();
    const to = msg.to | 0;
    const from = sess.faction;
    const reject = reason => ws.send(JSON.stringify({ type: "reject", reason }));
    if (to < 0 || to >= COUNTIES.length || to === from) return reject("bad-county");
    if (this.isAlly(from, to)) return reject("already-ally");
    if ((this.allyCooldownUntil[from] || 0) > now) return reject("ally-cooldown");
    if (this.proposals.some(p => p.status === "voting" && (p.from === from || p.to === from)))
      return reject("proposal-pending");
    const groupOf = c => (this.alliances.find(a => a.members.includes(c)) || { members: [c] }).members;
    const merged = [...new Set([...groupOf(from), ...groupOf(to)])];
    if (merged.length > 3) return reject("ally-full");
    const territory = merged.reduce((sum, c) => sum + this.owner.filter(o => o === c).length, 0);
    if (territory > N * 0.4) return reject("ally-too-big");
    const ranking = this.rankingOf(this.owner);
    const top2 = ranking.slice(0, 2).map(r => COUNTIES.indexOf(r.county));
    if (top2.includes(from) && top2.includes(to)) return reject("top2-no-ally");
    const proposal = {
      id: "ally" + now.toString(36) + Math.floor(Math.random() * 1e4).toString(36),
      kind: "ally", from, to, createdAt: now, endsAt: now + ALLY_VOTE_MS,
      votes: {}, status: "voting", proposer: sess.token,
    };
    this.proposals.push(proposal);
    this.allyCooldownUntil[from] = now + ALLY_PROPOSE_COOLDOWN_MS;
    this.events.push({ kind: "ally-propose", from: COUNTIES[from], to: COUNTIES[to],
      by: sess.name, at: now });
    this.persist();
    ws.send(JSON.stringify({ type: "ally-proposed", id: proposal.id, ally: this.allyState() }));
    this.scheduleBroadcast();
  }

  handleAllyExit(ws, sess, msg) {
    const now = Date.now();
    const from = sess.faction;
    const reject = reason => ws.send(JSON.stringify({ type: "reject", reason }));
    const alliance = this.alliances.find(a => a.members.includes(from));
    if (!alliance) return reject("no-alliance");
    if (now - alliance.since < ALLY_MIN_MS) return reject("ally-too-young");
    if (this.proposals.some(p => p.status === "voting" && p.from === from))
      return reject("proposal-pending");
    const proposal = {
      id: "exit" + now.toString(36), kind: "exit", from,
      to: alliance.members.find(m => m !== from),
      createdAt: now, endsAt: now + ALLY_VOTE_MS, votes: {}, status: "voting",
      proposer: sess.token,
    };
    this.proposals.push(proposal);
    this.persist();
    ws.send(JSON.stringify({ type: "ally-proposed", id: proposal.id, ally: this.allyState() }));
    this.scheduleBroadcast();
  }

  handleAllyVote(ws, sess, msg) {
    const now = Date.now();
    const reject = reason => ws.send(JSON.stringify({ type: "reject", reason }));
    const p = this.proposals.find(x => x.id === msg.id && x.status === "voting");
    if (!p) return reject("no-proposal");
    if (sess.faction !== p.from && sess.faction !== p.to) return reject("not-your-vote");
    if (p.kind === "exit" && sess.faction !== p.from) return reject("not-your-vote");
    const rec = this.players[sess.token];
    if (!rec || ((rec.battleDays || []).length === 0 && (rec.contrib || 0) <= 0))
      return reject("no-battle-record");
    // 同 IP 多帳號只算一票
    for (const tok of Object.keys(p.votes)) {
      if (tok !== sess.token && this.players[tok] && this.players[tok].ipHash &&
          this.players[tok].ipHash === sess.ipHash &&
          TOWNS[this.players[tok].home][1] === sess.faction)
        return reject("same-ip-vote");
    }
    p.votes[sess.token] = !!msg.yes; // 改票只算最後一票
    this.resolveProposal(p, now);
    this.persist();
    ws.send(JSON.stringify({ type: "ally-voted", id: p.id, status: p.status, ally: this.allyState() }));
    this.scheduleBroadcast();
  }

  resolveProposal(p, now) {
    if (p.status !== "voting") return;
    const counts = this.voteCounts(p);
    const sides = p.kind === "exit" ? [counts.from] : [counts.from, counts.to];
    // 提前結算：任一邊反對過半 eligible 直接否決；兩邊同意都過半 eligible 直接通過
    const earlyFail = sides.some(c => c.no > c.eligible / 2);
    const earlyPass = sides.every(c => c.yes > c.eligible / 2 && c.yes >= c.turnoutMin);
    let passed = null;
    if (earlyPass) passed = true;
    else if (earlyFail) passed = false;
    else if (now >= p.endsAt) {
      passed = sides.every(c => (c.yes + c.no) >= c.turnoutMin && c.yes > c.no);
    }
    if (passed === null) return;
    p.status = passed ? "passed" : "rejected";
    p.resolvedAt = now;
    if (!passed) {
      this.events.push({ kind: "ally-rejected", from: COUNTIES[p.from], to: COUNTIES[p.to], at: now });
      return;
    }
    if (p.kind === "exit") {
      const alliance = this.alliances.find(a => a.members.includes(p.from));
      if (alliance) {
        alliance.members = alliance.members.filter(m => m !== p.from);
        if (alliance.members.length < 2)
          this.alliances = this.alliances.filter(a => a !== alliance);
      }
      for (const m of this.alliesOf(p.from)) { /* 已移除，緩衝對象用 p.to */ }
      this.ceasefires.push({ a: p.from, b: p.to, until: now + ALLY_EXIT_CEASEFIRE_MS });
      this.allyCooldownUntil[p.from] = now + ALLY_EXIT_COOLDOWN_MS;
      this.events.push({ kind: "ally-exit", from: COUNTIES[p.from], to: COUNTIES[p.to], at: now });
    } else {
      const groupOf = c => this.alliances.find(a => a.members.includes(c));
      const ga = groupOf(p.from), gb = groupOf(p.to);
      const members = [...new Set([...(ga ? ga.members : [p.from]), ...(gb ? gb.members : [p.to])])];
      this.alliances = this.alliances.filter(a => a !== ga && a !== gb);
      this.alliances.push({ members, since: now });
      this.events.push({ kind: "ally-formed", members: members.map(m => COUNTIES[m]), at: now });
    }
  }

  resolveExpiredProposals(now) {
    for (const p of this.proposals) if (p.status === "voting" && now >= p.endsAt) this.resolveProposal(p, now);
    this.proposals = this.proposals.filter(p => p.status === "voting" || now - (p.resolvedAt || 0) < 86400e3);
    this.ceasefires = this.ceasefires.filter(c => c.until > now);
  }

  // ---- 邀請獎勵伺服器結算 ----
  handleInviteRegister(ws, sess, msg) {
    const code = String(msg.code || "").slice(0, 32);
    if (!/^[a-z0-9]{4,32}$/i.test(code)) return ws.send(JSON.stringify({ type: "reject", reason: "bad-code" }));
    const owner = this.inviteCodes[code];
    if (owner && owner !== sess.token) return ws.send(JSON.stringify({ type: "reject", reason: "code-taken" }));
    this.inviteCodes[code] = sess.token;
    this.persist();
    ws.send(JSON.stringify({ type: "invite-registered", code,
      invites: (this.players[sess.token] || {}).invites || 0 }));
  }

  handleInviteClaim(ws, sess, msg) {
    const code = String(msg.code || "").slice(0, 32);
    const rec = this.players[sess.token];
    const inviterTok = this.inviteCodes[code];
    if (!rec || !inviterTok || inviterTok === sess.token)
      return ws.send(JSON.stringify({ type: "reject", reason: "bad-invite" }));
    if (rec.invitedBy || rec.inviteSettled)
      return ws.send(JSON.stringify({ type: "reject", reason: "already-claimed" }));
    rec.pendingInvite = code;
    this.persist();
    ws.send(JSON.stringify({ type: "invite-claimed", note: "完成第一場（攻下任一鄉鎮）雙方得獎" }));
  }

  settleInvite(sess, rec) {
    if (!rec || rec.inviteSettled || !rec.pendingInvite) return;
    const inviterTok = this.inviteCodes[rec.pendingInvite];
    const inviter = inviterTok && this.players[inviterTok];
    rec.inviteSettled = true;
    const code = rec.pendingInvite;
    delete rec.pendingInvite;
    if (!inviter || inviterTok === sess.token) return;
    if (inviter.ipHash && sess.ipHash && inviter.ipHash === sess.ipHash) {
      this.events.push({ kind: "invite-rejected-self", by: sess.name, at: Date.now() });
      return; // 同 IP 自邀不發獎
    }
    rec.invitedBy = inviterTok;
    for (const r of [rec, inviter]) {
      r.coins = (r.coins || 0) + INVITE_REWARD.coins;
      r.items = r.items || { heal: 0, double: 0 };
      r.items.heal = (r.items.heal || 0) + INVITE_REWARD.heal;
      r.items.double = (r.items.double || 0) + INVITE_REWARD.double;
    }
    inviter.invites = (inviter.invites || 0) + 1;
    if (inviter.invites >= 1 && !inviter.titles.includes("招募者")) inviter.titles.push("招募者");
    this.events.push({ kind: "invite-settled", by: sess.name,
      inviter: inviter.name, invites: inviter.invites, at: Date.now() });
    for (const [peer, s] of this.sessions) {
      if (s.token === sess.token || s.token === inviterTok) {
        try { peer.send(JSON.stringify({ type: "invite-settled",
          coins: (this.players[s.token] || {}).coins,
          invites: (this.players[s.token] || {}).invites || 0,
          reward: INVITE_REWARD })); } catch {}
      }
    }
    this.persist();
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
    this.accrueScores();
    const tpe = new Date(Date.now() + 8 * 3600e3);
    const dateKey = tpe.toISOString().slice(0, 10);
    const mins = tpe.getUTCHours() * 60 + tpe.getUTCMinutes();
    if (this.battleOverride !== true && mins >= BATTLE_START_MIN && mins < BATTLE_END_MIN)
      return; // 主戰進行中不結算
    // 21:45 封盤：存昨晚最終版圖＋冠軍/MVP/宣言金句（戰報館與圖卡用，一份即可）
    const battleDate = mins < BATTLE_START_MIN
      ? new Date(Date.now() + 8 * 3600e3 - 86400e3).toISOString().slice(0, 10) : dateKey;
    if ((!this.lastNight || this.lastNight.date !== battleDate) &&
        Object.values(this.players).some(r => (r.nightly || 0) > 0)) {
      const rank = this.rankingOf(this.owner);
      const mvpRec = Object.values(this.players)
        .sort((a, b) => (b.nightly || 0) - (a.nightly || 0))[0];
      const wall = Object.entries(this.declarations || {})
        .filter(([, d]) => !d.hidden)
        .map(([idx, d]) => ({ town: TOWNS[+idx][0], text: d.text, by: d.by }))
        .slice(0, 12);
      this.lastNight = { date: battleDate, champion: rank[0].county,
        championTowns: rank[0].towns,
        mvp: mvpRec && (mvpRec.nightly || 0) >= 10 ? mvpRec.name : null,
        mvpTown: mvpRec ? TOWNS[mvpRec.home][0] : null,
        owner: this.owner.slice(), ranking: rank.slice(0, 5),
        declarations: wall, at: Date.now() };
      this.declarationWall = wall;
      this.events.push({ kind: "night-settled", date: battleDate,
        champion: rank[0].county, at: Date.now() });
      this.persist();
    }
    this.resolveExpiredProposals(Date.now());
    // 每週小結算（週一台北時間切換，冪等：同一週只結一次）
    const wk = weekKey(Date.now());
    if (!this.lastWeekly) this.lastWeekly = wk;
    else if (this.lastWeekly !== wk) {
      const settledWeek = this.lastWeekly;
      this.lastWeekly = wk;
      let mvpW = null;
      for (const rec of Object.values(this.players)) {
        if ((rec.weekly || 0) >= 10) {
          rec.coins = (rec.coins || 0) + rec.weekly;       // 金幣 = 週貢獻×1
          rec.exp = (rec.exp || 0) + rec.weekly * 2;
          if (!mvpW || rec.weekly > mvpW.weekly) mvpW = rec;
        }
        rec.weekly = 0;
      }
      if (mvpW) {
        mvpW.awards = mvpW.awards || {};
        mvpW.awards.weeklyMvp = (mvpW.awards.weeklyMvp || 0) + 1;
        mvpW.coins = (mvpW.coins || 0) + 100;
        const t = settledWeek.slice(5) + " 週MVP";
        if (!mvpW.titles.includes(t)) mvpW.titles.push(t);
      }
      this.events.push({ kind: "weekly-settled", week: settledWeek, at: Date.now() });
      this.persist();
    }
    // 領地維護：每日從縣市金庫扣款；付不起邊境/飛地守軍衰弱（不沒收）
    if (this.lastMaintenance !== dateKey) {
      this.lastMaintenance = dateKey;
      for (let c = 0; c < COUNTIES.length; c++) {
        const cost = this.maintenanceCost(c);
        if (cost <= 0) continue;
        const paid = Math.min(this.treasury[c] || 0, cost);
        this.treasury[c] = (this.treasury[c] || 0) - paid;
        if (paid < cost) {
          const tiers = this.tiersOf(c);
          for (const [idx, tier] of Object.entries(tiers)) {
            if (tier !== "core") {
              this.hp[idx] = Math.max(10, this.hp[idx] - 10);
              this.dirty.add(+idx);
            }
          }
          this.events.push({ kind: "maintenance-short", county: COUNTIES[c],
            cost, paid, at: Date.now() });
        }
      }
      this.persist();
    }
    let changed = false;
    const ranking = this.rankingOf(this.owner);
    const winner = ranking[0].county;
    for (const rec of Object.values(this.players)) {
      if (rec.lastNightly === dateKey) continue;
      rec._mvpScore = rec.nightly || 0;
      if ((rec.nightly || 0) >= 10) {
        rec.coins = (rec.coins || 0) + rec.nightly * 2;
        rec.exp = (rec.exp || 0) + rec.nightly * 3;
        if (COUNTIES[TOWNS[rec.home][1]] === winner) {
          const title = dateKey.slice(5) + " 戰役勝方";
          if (!rec.titles.includes(title)) rec.titles.push(title);
        }
        changed = true;
      }
      // 守家獎：當晚守家補血 >=3 次
      if ((rec.nightlyDefend || 0) >= 3) {
        rec.awards = rec.awards || {};
        rec.awards.defend = (rec.awards.defend || 0) + 1;
        rec.coins = (rec.coins || 0) + 50;
        const t = dateKey.slice(5) + " 守家成功";
        if (!rec.titles.includes(t)) rec.titles.push(t);
        changed = true;
      }
      rec.nightly = 0; rec.nightlyDefend = 0; rec.nightlyCaptures = 0;
      rec.lastNightly = dateKey;
    }
    // MVP：當晚貢獻最高且達門檻者
    const mvp = Object.values(this.players)
      .filter(r => r.lastNightly === dateKey && (r._mvpScore || 0) >= 10)
      .sort((a, b) => b._mvpScore - a._mvpScore)[0];
    if (mvp && mvp._mvpDate !== dateKey) {
      mvp._mvpDate = dateKey;
      mvp.awards = mvp.awards || {};
      mvp.awards.mvp = (mvp.awards.mvp || 0) + 1;
      mvp.coins = (mvp.coins || 0) + 50;
      const t = dateKey.slice(5) + " MVP";
      if (!mvp.titles.includes(t)) mvp.titles.push(t);
      changed = true;
    }
    if (changed) this.persist();
  }

  handleReserve(ws, sess) {
    const state = this.reservationState(sess);
    // token/IP 雙去重，每日重置，絕不灌假人數
    if (!this.reservations.tokens.includes(sess.token) &&
        !this.reservations.ips.includes(sess.ipHash)) {
      this.reservations.tokens.push(sess.token);
      this.reservations.ips.push(sess.ipHash);
      this.persist();
    }
    ws.send(JSON.stringify({ type: "reserved",
      count: this.reservations.tokens.length,
      mine: this.reservations.tokens.includes(sess.token), date: state.date }));
  }
  handleCard(ws, sess, msg) {
    const n = this.metricNight(taipeiDate());
    if (msg.action === "share") {
      n.shares++;
      if (!n.shareUsers.includes(sess.token)) n.shareUsers.push(sess.token);
    } else {
      n.cards++;
      if (!n.cardUsers.includes(sess.token)) n.cardUsers.push(sess.token);
    }
    this.persist();
    ws.send(JSON.stringify({ type: "card-counted", action: msg.action || "make" }));
  }

  handleDeclare(ws, sess, msg) {
    const idx = msg.idx | 0;
    const text = String(msg.text || "").trim().slice(0, 15);
    if (idx < 0 || idx >= N || !text)
      return ws.send(JSON.stringify({ type: "reject", reason: "bad-declaration" }));
    if (this.owner[idx] !== sess.faction)
      return ws.send(JSON.stringify({ type: "reject", reason: "not-your-town" }));
    if (!isCleanText(text))
      return ws.send(JSON.stringify({ type: "reject", reason: "bad-words" }));
    this.declarations = this.declarations || {};
    this.declarations[idx] = { text, by: sess.name, faction: sess.faction,
      at: Date.now(), expiresAt: Date.now() + DECLARATION_MS, reports: [], hidden: false };
    this.events.push({ kind: "declaration", idx, town: TOWNS[idx][0], text,
      by: sess.name, expiresAt: this.declarations[idx].expiresAt, at: Date.now() });
    this.dirty.add(idx);
    this.persist();
    this.scheduleBroadcast();
    ws.send(JSON.stringify({ type: "declared", idx, text }));
  }
  handleReportDeclaration(ws, sess, msg) {
    const idx = msg.idx | 0;
    const d = (this.declarations || {})[idx];
    if (!d || d.hidden || d.expiresAt <= Date.now()) return;
    d.reports = d.reports || [];
    if (!d.reports.includes(sess.token)) d.reports.push(sess.token); // 同一人只算一次
    if (d.reports.length >= 3) {
      d.hidden = true;
      this.events.push({ kind: "declaration-hidden", idx, town: TOWNS[idx][0], at: Date.now() });
      this.dirty.add(idx);
      this.scheduleBroadcast();
    }
    this.persist();
    ws.send(JSON.stringify({ type: "reported", idx, reports: d.reports.length, hidden: !!d.hidden }));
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
      if ((s.faction === sess.faction || this.isAlly(sess.faction, s.faction)) && peer !== ws) {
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
    // No changes = no wake-up message. Online counts ride the next delta
    // or the connecting player's own snapshot; idle rooms stay hibernated.
    if (!this.dirty.size && !this.events.length) return;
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
          scores: this.scoreRanking(),
          declarations: this.liveDeclarations(),
          countyPanel: this.countyPanel(s.faction),
          ally: this.allyState(),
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
    if (url.pathname.startsWith("/debate/")) {
      const u = new URL(request.url);
      u.searchParams.set("iph", hashStr(request.headers.get("cf-connecting-ip") || "unknown"));
      return stub.fetch(new Request(u, request));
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
