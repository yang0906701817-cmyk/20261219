var GameConfig = {
  title: "我要成為桌球王",
  initialLives: 3,
  maxLives: 3,
  stampCount: 5,
  rules: [
    "在主場館大廳自由移動，走近或點擊各館室大門即可進入挑戰。",
    "前四關會考驗桌球知識、體能、裁判手勢與球拍保養（保留愛心機制）。",
    "集滿前四關後，到第 5 關「實戰對打室」與機器人進行 11 分制對戰（不扣愛心）。",
    "收集全部 5 枚印章即可前往頒獎台，成為集章王者！"
  ],
  avatarOptions: {
    hairStyles: [
      { id: "short", name: "清爽短髮" },
      { id: "long", name: "柔順長髮" },
      { id: "ponytail", name: "元氣馬尾" },
      { id: "bob", name: "甜美鮑伯" },
      { id: "curly", name: "捲捲短髮" },
      { id: "bang", name: "齊瀏海" },
      { id: "spiky", name: "俐落刺蝟頭" }
    ],
    hairColors: [
      { id: "#392b36", name: "深可可黑" },
      { id: "#8b5e3c", name: "暖栗棕" },
      { id: "#e8bd55", name: "陽光金" },
      { id: "#e85d75", name: "莓果紅" },
      { id: "#3d8fd1", name: "海洋藍" },
      { id: "#8c68bd", name: "薰衣草紫" }
    ],
    topStyles: [
      { id: "tee", name: "運動 T 恤" },
      { id: "jersey", name: "球衣背號" },
      { id: "hoodie", name: "連帽衫" },
      { id: "polo", name: "Polo 衫" },
      { id: "jacket", name: "教練外套" }
    ],
    colors: [
      { id: "#e85d75", name: "珊瑚紅" },
      { id: "#3d8fd1", name: "球館藍" },
      { id: "#49a783", name: "草地綠" },
      { id: "#f4b942", name: "冠軍金" },
      { id: "#8c68bd", name: "星辰紫" },
      { id: "#3b3f4a", name: "炭灰黑" },
      { id: "#f2efe8", name: "純淨白" }
    ],
    bottomStyles: [
      { id: "pants", name: "運動長褲" },
      { id: "shorts", name: "訓練短褲" },
      { id: "skirt", name: "百褶裙" },
      { id: "leggings", name: "緊身褲" }
    ],
    headwears: [
      { id: "none", name: "無" },
      { id: "cap", name: "運動鴨舌帽" },
      { id: "headband", name: "止汗頭帶" },
      { id: "bow", name: "蝴蝶結" },
      { id: "headphones", name: "耳罩耳機" }
    ],
    backpacks: [
      { id: "none", name: "無" },
      { id: "schoolbag", name: "書包" },
      { id: "rackets", name: "球拍袋" },
      { id: "bottle", name: "水壺袋" }
    ],
    pets: [
      { id: "bunny", name: "棉花糖兔" },
      { id: "cat", name: "招財橘貓" },
      { id: "dog", name: "旺旺小狗" },
      { id: "hamster", name: "倉鼠團子" },
      { id: "turtle", name: "小龜教練" }
    ]
  },
  halls: [
    {
      id: "encyclopedia",
      name: "桌球百科室",
      topic: "桌球規則與計分",
      color: "#c9915a",
      introLines: [
        "歡迎來到桌球百科室！這裡整理了發球輪替、11 分制與基本犯規。",
        "先打好觀念基礎，最後一關跟機器人對戰才不會吃虧。"
      ]
    },
    {
      id: "energy",
      name: "體能補給站",
      topic: "熱身、補水與步伐",
      color: "#49a783",
      introLines: [
        "上場前別忘了暖身與補水！",
        "選對恢復與步伐策略，就能拿到體能印章。"
      ]
    },
    {
  name: "球路反應室",
  topic: "臨場判球與球路反應",
  color: "#f4b942",
  introLines: [
    "看準球路，在倒數結束前按下正確判決！",
    "限時內答對 4 題就收下「球路印章」，切記超時或判錯會扣愛心。"
  ]
  },
    {
      id: "workshop",
      name: "球拍修復工坊",
      topic: "膠皮保養與握拍",
      color: "#e85d75",
      introLines: [
        "好的拍子要靠正確的保養與清潔。",
        "通過工坊考驗，準備迎接最終對決！"
      ]
    },
    {
      id: "rally",
      name: "實戰對打室",
      topic: "11 分制機器人對戰",
      color: "#5fb8e8",
      introLines: [
        "壓軸關卡來了！點擊滑鼠發球，拖曳越大力球速越快、達標可殺球。",
        "本關不扣愛心，先拿 11 分就贏；輸了回大廳隨時可再重來！"
      ]
    }
  ]
};