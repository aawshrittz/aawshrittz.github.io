/* ------------------------------------------------------------------
   The music database. Each song is stored once; playlists list song ids
   in play order, so one song can appear in several playlists.
   official: false means the YouTube upload is not from the artist or label.
   log: [ { date: "2026-12-20", title: "", note: "" } ]
------------------------------------------------------------------- */
window.MUSIC = {
  songs: [
    {"id":"mystery-of-love","title":"Mystery of Love","artist":"Sufjan Stevens","album":"Call Me By Your Name (Original Motion Picture Soundtrack)","videoId":"4WTt69YO2VI","official":true,"thumbnail":"https://i.ytimg.com/vi/4WTt69YO2VI/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"idol-bts","title":"IDOL","artist":"BTS","album":"Love Yourself: Answer","videoId":"pBuZEGYXA6E","official":true,"thumbnail":"https://i.ytimg.com/vi/pBuZEGYXA6E/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"sweater-weather","title":"Sweater Weather","artist":"The Neighbourhood","album":"I Love You.","videoId":"GCdwKhTtNNw","official":true,"thumbnail":"https://i.ytimg.com/vi/GCdwKhTtNNw/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"be-alright","title":"Be Alright","artist":"Dean Lewis","album":"A Place We Knew","videoId":"I0czvJ_jikg","official":true,"thumbnail":"https://i.ytimg.com/vi/I0czvJ_jikg/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"idol-en","title":"IDOL (English Version)","artist":"YOASOBI","album":"","videoId":"RkjSfZ30GM4","official":true,"thumbnail":"https://i.ytimg.com/vi/RkjSfZ30GM4/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"idol-ja","title":"IDOL (Japanese Version) アイドル","artist":"YOASOBI","album":"","videoId":"ZRtdQ81jPUQ","official":true,"thumbnail":"https://i.ytimg.com/vi/ZRtdQ81jPUQ/mqdefault.jpg","playlists":["sad-hours","japanese-archive"],"anime":""},
    {"id":"harvey","title":"Harvey","artist":"Her's","album":"Invitation to Her's","videoId":"gaA7RAy5rYg","official":true,"thumbnail":"https://i.ytimg.com/vi/gaA7RAy5rYg/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"lovers-rock","title":"Lovers Rock","artist":"TV Girl","album":"French Exit","videoId":"j_sG_Juncn8","official":true,"thumbnail":"https://i.ytimg.com/vi/j_sG_Juncn8/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"sailor-song","title":"Sailor Song","artist":"Gigi Perez","album":"","videoId":"1lrFsXkT_rM","official":true,"thumbnail":"https://i.ytimg.com/vi/1lrFsXkT_rM/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"fell-in-october","title":"we fell in love in october","artist":"girl in red","album":"","videoId":"iggmiF7DNoM","official":true,"thumbnail":"https://i.ytimg.com/vi/iggmiF7DNoM/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"someone-you-loved","title":"Someone You Loved","artist":"Lewis Capaldi","album":"Divinely Uninspired to a Hellish Extent","videoId":"zABLecsR5UE","official":true,"thumbnail":"https://i.ytimg.com/vi/zABLecsR5UE/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"partys-over","title":"when the party's over","artist":"Billie Eilish","album":"When We All Fall Asleep, Where Do We Go?","videoId":"pbMwTqkKSps","official":true,"thumbnail":"https://i.ytimg.com/vi/pbMwTqkKSps/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"another-love","title":"Another Love","artist":"Tom Odell","album":"Long Way Down","videoId":"MwpMEbgC7DA","official":true,"thumbnail":"https://i.ytimg.com/vi/MwpMEbgC7DA/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"heather","title":"Heather","artist":"Conan Gray","album":"Kid Krow","videoId":"GPUg7n8-M6o","official":true,"thumbnail":"https://i.ytimg.com/vi/GPUg7n8-M6o/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"drivers-license","title":"drivers license","artist":"Olivia Rodrigo","album":"SOUR","videoId":"ZmDBbnmKpqQ","official":true,"thumbnail":"https://i.ytimg.com/vi/ZmDBbnmKpqQ/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"glimpse-of-us","title":"Glimpse of Us","artist":"Joji","album":"Smithereens","videoId":"NgsWGfUlwJI","official":true,"thumbnail":"https://i.ytimg.com/vi/NgsWGfUlwJI/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"slow-dancing","title":"SLOW DANCING IN THE DARK","artist":"Joji","album":"BALLADS 1","videoId":"K3Qzzggn--s","official":true,"thumbnail":"https://i.ytimg.com/vi/K3Qzzggn--s/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"night-we-met","title":"The Night We Met","artist":"Lord Huron","album":"Strange Trails","videoId":"KtlgYxa6BMU","official":true,"thumbnail":"https://i.ytimg.com/vi/KtlgYxa6BMU/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"somebody-else","title":"Somebody Else","artist":"The 1975","album":"","videoId":"Bimd2nZirT4","official":true,"thumbnail":"https://i.ytimg.com/vi/Bimd2nZirT4/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"apocalypse","title":"Apocalypse","artist":"Cigarettes After Sex","album":"Cigarettes After Sex","videoId":"sElE_BfQ67s","official":true,"thumbnail":"https://i.ytimg.com/vi/sElE_BfQ67s/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"space-song","title":"Space Song","artist":"Beach House","album":"Depression Cherry","videoId":"RBtlPT23PTM","official":true,"thumbnail":"https://i.ytimg.com/vi/RBtlPT23PTM/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"no-1-party-anthem","title":"No. 1 Party Anthem","artist":"Arctic Monkeys","album":"AM","videoId":"mGUjVbsYG6E","official":true,"thumbnail":"https://i.ytimg.com/vi/mGUjVbsYG6E/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"line-without-a-hook","title":"Line Without a Hook","artist":"Ricky Montgomery","album":"","videoId":"8JW6qzPCkE8","official":true,"thumbnail":"https://i.ytimg.com/vi/8JW6qzPCkE8/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"ghost-of-you","title":"Ghost of You","artist":"5 Seconds of Summer","album":"Youngblood","videoId":"-T-vhGL9fP8","official":false,"thumbnail":"https://i.ytimg.com/vi/-T-vhGL9fP8/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"i-wanna-be-yours","title":"I Wanna Be Yours","artist":"Arctic Monkeys","album":"AM","videoId":"nyuo9-OjNNg","official":true,"thumbnail":"https://i.ytimg.com/vi/nyuo9-OjNNg/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"freaks","title":"Freaks","artist":"Surf Curse","album":"Buds","videoId":"NfMegACVJQw","official":true,"thumbnail":"https://i.ytimg.com/vi/NfMegACVJQw/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"washing-machine-heart","title":"Washing Machine Heart","artist":"Mitski","album":"Be the Cowboy","videoId":"3vjkh-acmTE","official":true,"thumbnail":"https://i.ytimg.com/vi/3vjkh-acmTE/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"liability","title":"Liability","artist":"Lorde","album":"Melodrama","videoId":"BtvJaNeELic","official":true,"thumbnail":"https://i.ytimg.com/vi/BtvJaNeELic/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"skinny-love","title":"Skinny Love","artist":"Bon Iver","album":"For Emma, Forever Ago","videoId":"95FyXUHv8hk","official":true,"thumbnail":"https://i.ytimg.com/vi/95FyXUHv8hk/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"let-her-go","title":"Let Her Go","artist":"Passenger","album":"All the Little Lights","videoId":"RBumgq5yVrA","official":true,"thumbnail":"https://i.ytimg.com/vi/RBumgq5yVrA/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"before-you-go","title":"Before You Go","artist":"Lewis Capaldi","album":"","videoId":"Jtauh8GcxBY","official":true,"thumbnail":"https://i.ytimg.com/vi/Jtauh8GcxBY/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"ocean-eyes","title":"ocean eyes","artist":"Billie Eilish","album":"dont smile at me","videoId":"viimfQi_pUw","official":true,"thumbnail":"https://i.ytimg.com/vi/viimfQi_pUw/mqdefault.jpg","playlists":["sad-hours"],"anime":""},
    {"id":"cruel-angel","title":"A Cruel Angel's Thesis 残酷な天使のテーゼ","artist":"Yoko Takahashi","album":"","videoId":"o6wtDPVkKqI","official":true,"thumbnail":"https://i.ytimg.com/vi/o6wtDPVkKqI/mqdefault.jpg","playlists":["anime-transmissions","japanese-archive"],"anime":"evangelion"},
    {"id":"fly-me","title":"Fly Me to the Moon","artist":"Claire Littley","album":"","videoId":"oy5ouz2x3TA","official":false,"thumbnail":"https://i.ytimg.com/vi/oy5ouz2x3TA/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"evangelion"},
    {"id":"one-last-kiss","title":"One Last Kiss","artist":"Hikaru Utada","album":"","videoId":"0Uhh62MUEic","official":true,"thumbnail":"https://i.ytimg.com/vi/0Uhh62MUEic/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"evangelion"},
    {"id":"beautiful-world","title":"Beautiful World","artist":"Hikaru Utada","album":"","videoId":"jmKRgqWGrWc","official":true,"thumbnail":"https://i.ytimg.com/vi/jmKRgqWGrWc/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"evangelion"},
    {"id":"komm-susser-tod","title":"Komm, süsser Tod","artist":"Arianne","album":"The End of Evangelion","videoId":"mdhW2e-VZNQ","official":true,"thumbnail":"https://i.ytimg.com/vi/mdhW2e-VZNQ/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"evangelion"},
    {"id":"thanatos","title":"Thanatos -If I Can't Be Yours-","artist":"Shiro Sagisu","album":"","videoId":"MAjgCHW-KnE","official":true,"thumbnail":"https://i.ytimg.com/vi/MAjgCHW-KnE/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"evangelion"},
    {"id":"decisive-battle","title":"Decisive Battle","artist":"Shiro Sagisu","album":"","videoId":"o1Eo3VW693Q","official":true,"thumbnail":"https://i.ytimg.com/vi/o1Eo3VW693Q/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"evangelion"},
    {"id":"rei-i","title":"Rei I","artist":"Shiro Sagisu","album":"","videoId":"3Z4pU9M-SxM","official":true,"thumbnail":"https://i.ytimg.com/vi/3Z4pU9M-SxM/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"evangelion"},
    {"id":"go","title":"GO!!!","artist":"FLOW","album":"","videoId":"zejYD43HyQo","official":true,"thumbnail":"https://i.ytimg.com/vi/zejYD43HyQo/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"naruto"},
    {"id":"blue-bird","title":"Blue Bird ブルーバード","artist":"Ikimonogakari","album":"","videoId":"KpsJWFuVTdI","official":true,"thumbnail":"https://i.ytimg.com/vi/KpsJWFuVTdI/mqdefault.jpg","playlists":["anime-transmissions","japanese-archive"],"anime":"naruto"},
    {"id":"silhouette","title":"Silhouette","artist":"KANA-BOON","album":"","videoId":"dlFA0Zq1k2A","official":true,"thumbnail":"https://i.ytimg.com/vi/dlFA0Zq1k2A/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"naruto"},
    {"id":"haruka-kanata","title":"Haruka Kanata","artist":"ASIAN KUNG-FU GENERATION","album":"","videoId":"nJ6A6GC_ki4","official":true,"thumbnail":"https://i.ytimg.com/vi/nJ6A6GC_ki4/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"naruto"},
    {"id":"sign","title":"Sign","artist":"FLOW","album":"","videoId":"97dkzVU4p-M","official":true,"thumbnail":"https://i.ytimg.com/vi/97dkzVU4p-M/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"naruto"},
    {"id":"wind","title":"Wind","artist":"Akeboshi","album":"","videoId":"wzoIZO8WbI8","official":true,"thumbnail":"https://i.ytimg.com/vi/wzoIZO8WbI8/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"naruto"},
    {"id":"sadness-and-sorrow","title":"Sadness and Sorrow","artist":"Toshio Masuda","album":"","videoId":"wEWF2xh5E8s","official":false,"thumbnail":"https://i.ytimg.com/vi/wEWF2xh5E8s/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"naruto"},
    {"id":"samidare","title":"Samidare (Early Summer Rain)","artist":"Yasuharu Takanashi","album":"","videoId":"_6N9f1ad9Ow","official":false,"thumbnail":"https://i.ytimg.com/vi/_6N9f1ad9Ow/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"naruto"},
    {"id":"girei","title":"Girei (Pain's Theme)","artist":"Yasuharu Takanashi","album":"","videoId":"PCfiqY05BpA","official":false,"thumbnail":"https://i.ytimg.com/vi/PCfiqY05BpA/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"naruto"},
    {"id":"fighting-spirit","title":"The Raising Fighting Spirit","artist":"Toshio Masuda","album":"","videoId":"mjjkHg5FOhk","official":false,"thumbnail":"https://i.ytimg.com/vi/mjjkHg5FOhk/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"naruto"},
    {"id":"guren-no-yumiya","title":"Guren no Yumiya 紅蓮の弓矢","artist":"Linked Horizon","album":"","videoId":"2B6nj38AdD0","official":true,"thumbnail":"https://i.ytimg.com/vi/2B6nj38AdD0/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"attack-on-titan"},
    {"id":"shinzou","title":"Shinzou wo Sasageyo! 心臓を捧げよ！","artist":"Linked Horizon","album":"","videoId":"8QPyFlJNmus","official":true,"thumbnail":"https://i.ytimg.com/vi/8QPyFlJNmus/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"attack-on-titan"},
    {"id":"the-rumbling","title":"The Rumbling","artist":"SiM","album":"","videoId":"OBqw818mQ1E","official":true,"thumbnail":"https://i.ytimg.com/vi/OBqw818mQ1E/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"attack-on-titan"},
    {"id":"my-war","title":"My War 僕の戦争","artist":"Shinsei Kamattechan","album":"","videoId":"goXKlOozyx8","official":true,"thumbnail":"https://i.ytimg.com/vi/goXKlOozyx8/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"attack-on-titan"},
    {"id":"zankoku-na-sekai","title":"Utsukushiki Zankoku na Sekai","artist":"Yoko Hikasa","album":"","videoId":"p_xPXSoVFjU","official":false,"thumbnail":"https://i.ytimg.com/vi/p_xPXSoVFjU/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"attack-on-titan"},
    {"id":"akuma-no-ko","title":"Akuma no Ko 悪魔の子","artist":"Ai Higuchi","album":"","videoId":"N4F3bjlL_H4","official":true,"thumbnail":"https://i.ytimg.com/vi/N4F3bjlL_H4/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"attack-on-titan"},
    {"id":"call-of-silence","title":"Call of Silence","artist":"Hiroyuki Sawano","album":"","videoId":"B-1ZzOp0UUA","official":true,"thumbnail":"https://i.ytimg.com/vi/B-1ZzOp0UUA/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"attack-on-titan"},
    {"id":"vogel-im-kafig","title":"Vogel im Käfig","artist":"Hiroyuki Sawano","album":"","videoId":"H76_uW1Fnso","official":true,"thumbnail":"https://i.ytimg.com/vi/H76_uW1Fnso/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"attack-on-titan"},
    {"id":"youseebiggirl","title":"YouSeeBIGGIRL/T:T","artist":"Hiroyuki Sawano","album":"","videoId":"vy63u2hKoPE","official":true,"thumbnail":"https://i.ytimg.com/vi/vy63u2hKoPE/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"attack-on-titan"},
    {"id":"attack-on-titan","title":"ətˈæk 0N tάɪtn","artist":"Hiroyuki Sawano","album":"","videoId":"zroFzv7sFis","official":true,"thumbnail":"https://i.ytimg.com/vi/zroFzv7sFis/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"attack-on-titan"},
    {"id":"kick-back","title":"KICK BACK","artist":"Kenshi Yonezu","album":"","videoId":"M2cckDmNLMI","official":true,"thumbnail":"https://i.ytimg.com/vi/M2cckDmNLMI/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"chainsaw-man"},
    {"id":"chainsaw-blood","title":"CHAINSAW BLOOD","artist":"Vaundy","album":"","videoId":"FL1QjjkZVm4","official":true,"thumbnail":"https://i.ytimg.com/vi/FL1QjjkZVm4/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"chainsaw-man"},
    {"id":"hawatari","title":"Hawatari Nioku Centi 刃渡り2億センチ","artist":"Maximum the Hormone","album":"","videoId":"HEwAiwttN10","official":true,"thumbnail":"https://i.ytimg.com/vi/HEwAiwttN10/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"chainsaw-man"},
    {"id":"fight-song","title":"Fight Song ファイトソング","artist":"Eve","album":"","videoId":"2eOg5DoYuwU","official":true,"thumbnail":"https://i.ytimg.com/vi/2eOg5DoYuwU/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"chainsaw-man"},
    {"id":"chu-tayousei","title":"Chu, Tayousei. ちゅ、多様性。","artist":"ano","album":"","videoId":"-lec--FlSJ4","official":true,"thumbnail":"https://i.ytimg.com/vi/-lec--FlSJ4/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"chainsaw-man"},
    {"id":"iris-out","title":"IRIS OUT","artist":"Kenshi Yonezu","album":"","videoId":"LmZD-TU96q4","official":true,"thumbnail":"https://i.ytimg.com/vi/LmZD-TU96q4/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"chainsaw-man"},
    {"id":"jane-doe","title":"JANE DOE","artist":"Kenshi Yonezu, Hikaru Utada","album":"","videoId":"sPLqsLsooJY","official":true,"thumbnail":"https://i.ytimg.com/vi/sPLqsLsooJY/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"chainsaw-man"},
    {"id":"edge-of-chainsaw","title":"edge of chainsaw","artist":"kensuke ushio","album":"Chainsaw Man Original Soundtrack","videoId":"-3vf15mZatA","official":true,"thumbnail":"https://i.ytimg.com/vi/-3vf15mZatA/mqdefault.jpg","playlists":["anime-transmissions"],"anime":"chainsaw-man"},
    {"id":"yoru-ni-kakeru","title":"Racing into the Night 夜に駆ける","artist":"YOASOBI","album":"","videoId":"x8VYWazR5mE","official":true,"thumbnail":"https://i.ytimg.com/vi/x8VYWazR5mE/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"gunjo","title":"Gunjo 群青","artist":"YOASOBI","album":"","videoId":"Y4nEEZwckuU","official":true,"thumbnail":"https://i.ytimg.com/vi/Y4nEEZwckuU/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"lemon","title":"Lemon","artist":"Kenshi Yonezu","album":"STRAY SHEEP","videoId":"SX_ViT4Ra7k","official":true,"thumbnail":"https://i.ytimg.com/vi/SX_ViT4Ra7k/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"pretender","title":"Pretender","artist":"Official HIGE DANdism","album":"","videoId":"TQ8WlA2GXbk","official":true,"thumbnail":"https://i.ytimg.com/vi/TQ8WlA2GXbk/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"shinunoga-e-wa","title":"Shinunoga E-Wa 死ぬのがいいわ","artist":"Fujii Kaze","album":"","videoId":"dawrQnvwMTY","official":true,"thumbnail":"https://i.ytimg.com/vi/dawrQnvwMTY/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"mayonaka-no-door","title":"Mayonaka no Door ~ Stay With Me","artist":"Miki Matsubara","album":"","videoId":"nuU2YHtxMik","official":true,"thumbnail":"https://i.ytimg.com/vi/nuU2YHtxMik/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"plastic-love","title":"Plastic Love","artist":"Mariya Takeuchi","album":"Variety","videoId":"T_lC2O1oIew","official":true,"thumbnail":"https://i.ytimg.com/vi/T_lC2O1oIew/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"night-dancer","title":"NIGHT DANCER","artist":"imase","album":"","videoId":"kagoEGKHZvU","official":true,"thumbnail":"https://i.ytimg.com/vi/kagoEGKHZvU/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"odoriko","title":"Odoriko 踊り子","artist":"Vaundy","album":"","videoId":"7HgJIAUtICU","official":true,"thumbnail":"https://i.ytimg.com/vi/7HgJIAUtICU/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"kaiju-no-hanauta","title":"Kaiju no Hanauta 怪獣の花唄","artist":"Vaundy","album":"","videoId":"UM9XNpgrqVk","official":true,"thumbnail":"https://i.ytimg.com/vi/UM9XNpgrqVk/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"dry-flower","title":"Dry Flower ドライフラワー","artist":"Yuuri","album":"","videoId":"kzZ6KXDM1RI","official":true,"thumbnail":"https://i.ytimg.com/vi/kzZ6KXDM1RI/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"unravel","title":"unravel","artist":"TK from Ling tosite sigure","album":"","videoId":"Fve_lHIPa-I","official":true,"thumbnail":"https://i.ytimg.com/vi/Fve_lHIPa-I/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"gurenge","title":"Gurenge 紅蓮華","artist":"LiSA","album":"","videoId":"x1FV6IrjZCY","official":true,"thumbnail":"https://i.ytimg.com/vi/x1FV6IrjZCY/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"kaikai-kitan","title":"Kaikai Kitan 廻廻奇譚","artist":"Eve","album":"","videoId":"1tk1pqwrOys","official":true,"thumbnail":"https://i.ytimg.com/vi/1tk1pqwrOys/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"nandemonaiya","title":"Nandemonaiya なんでもないや","artist":"RADWIMPS","album":"Your Name.","videoId":"n89SKAymNfA","official":true,"thumbnail":"https://i.ytimg.com/vi/n89SKAymNfA/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"zenzenzense","title":"Zenzenzense 前前前世","artist":"RADWIMPS","album":"Your Name.","videoId":"PDSkFeMVNFs","official":true,"thumbnail":"https://i.ytimg.com/vi/PDSkFeMVNFs/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"marigold","title":"Marigold マリーゴールド","artist":"Aimyon","album":"","videoId":"0xSiBpUdW4E","official":true,"thumbnail":"https://i.ytimg.com/vi/0xSiBpUdW4E/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"show","title":"Show 唱","artist":"Ado","album":"","videoId":"pgXpM4l_MwI","official":true,"thumbnail":"https://i.ytimg.com/vi/pgXpM4l_MwI/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"usseewa","title":"Usseewa うっせぇわ","artist":"Ado","album":"","videoId":"Qp3b-RXtz4w","official":true,"thumbnail":"https://i.ytimg.com/vi/Qp3b-RXtz4w/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"first-love","title":"First Love","artist":"Hikaru Utada","album":"First Love","videoId":"o1sUaVJUeB0","official":true,"thumbnail":"https://i.ytimg.com/vi/o1sUaVJUeB0/mqdefault.jpg","playlists":["japanese-archive"],"anime":""},
    {"id":"daddy-dj","title":"Daddy DJ","artist":"Daddy DJ","album":"","videoId":"tiKcjawMVgI","official":true,"thumbnail":"https://i.ytimg.com/vi/tiKcjawMVgI/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"all-i-ever-wanted","title":"All I Ever Wanted","artist":"Basshunter","album":"","videoId":"P3CxhBIrBho","official":true,"thumbnail":"https://i.ytimg.com/vi/P3CxhBIrBho/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"dota","title":"DotA","artist":"Basshunter","album":"","videoId":"qTsaS1Tm-Ic","official":true,"thumbnail":"https://i.ytimg.com/vi/qTsaS1Tm-Ic/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"krushsexx-1","title":"KRUSHSEXX (Krushsex 1)","artist":"nightfxrce & dvspair","album":"","videoId":"6k_zsmW2rHw","official":true,"thumbnail":"https://i.ytimg.com/vi/6k_zsmW2rHw/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"krushsexx-2","title":"KRUSHSEXX 2 (Krushsex 2)","artist":"nightfxrce & dvspair","album":"","videoId":"1A0PcblcMVg","official":false,"thumbnail":"https://i.ytimg.com/vi/1A0PcblcMVg/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"better-off-alone","title":"Better Off Alone","artist":"Alice Deejay","album":"","videoId":"Lgs9QUtWc3M","official":true,"thumbnail":"https://i.ytimg.com/vi/Lgs9QUtWc3M/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"blue","title":"Blue (Da Ba Dee)","artist":"Eiffel 65","album":"Europop","videoId":"68ugkg9RePc","official":true,"thumbnail":"https://i.ytimg.com/vi/68ugkg9RePc/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"sandstorm","title":"Sandstorm","artist":"Darude","album":"Before the Storm","videoId":"y6120QOlsfU","official":true,"thumbnail":"https://i.ytimg.com/vi/y6120QOlsfU/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"boom-boom","title":"Boom, Boom, Boom, Boom!!","artist":"Vengaboys","album":"","videoId":"llyiQ4I-mcQ","official":true,"thumbnail":"https://i.ytimg.com/vi/llyiQ4I-mcQ/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"castles-in-the-sky","title":"Castles in the Sky","artist":"Ian Van Dahl","album":"","videoId":"efjc146v3hA","official":true,"thumbnail":"https://i.ytimg.com/vi/efjc146v3hA/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"everytime-we-touch","title":"Everytime We Touch","artist":"Cascada","album":"","videoId":"LjZ2zwXbta4","official":true,"thumbnail":"https://i.ytimg.com/vi/LjZ2zwXbta4/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"now-youre-gone","title":"Now You're Gone","artist":"Basshunter","album":"","videoId":"IgFwiCApH7E","official":true,"thumbnail":"https://i.ytimg.com/vi/IgFwiCApH7E/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"around-the-world","title":"Around the World (La La La La La)","artist":"ATC","album":"","videoId":"Se237UXFKlQ","official":true,"thumbnail":"https://i.ytimg.com/vi/Se237UXFKlQ/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"what-is-love","title":"What Is Love","artist":"Haddaway","album":"","videoId":"HEXWRTEbj1I","official":true,"thumbnail":"https://i.ytimg.com/vi/HEXWRTEbj1I/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"rhythm-is-a-dancer","title":"Rhythm Is a Dancer","artist":"SNAP!","album":"","videoId":"JYIaWeVL1JM","official":true,"thumbnail":"https://i.ytimg.com/vi/JYIaWeVL1JM/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"freed-from-desire","title":"Freed From Desire","artist":"GALA","album":"","videoId":"p3l7fgvrEKM","official":true,"thumbnail":"https://i.ytimg.com/vi/p3l7fgvrEKM/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"children","title":"Children","artist":"Robert Miles","album":"Dreamland","videoId":"DvyCbevQbtI","official":true,"thumbnail":"https://i.ytimg.com/vi/DvyCbevQbtI/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"the-nights","title":"The Nights","artist":"Avicii","album":"","videoId":"UtF6Jej8yb4","official":true,"thumbnail":"https://i.ytimg.com/vi/UtF6Jej8yb4/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"levels","title":"Levels","artist":"Avicii","album":"","videoId":"_ovdm2yX4MA","official":true,"thumbnail":"https://i.ytimg.com/vi/_ovdm2yX4MA/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"stereo-love","title":"Stereo Love","artist":"Edward Maya & Vika Jigulina","album":"","videoId":"p-Z3YrHJ1sU","official":true,"thumbnail":"https://i.ytimg.com/vi/p-Z3YrHJ1sU/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"caramelldansen","title":"Caramelldansen","artist":"Caramella Girls","album":"","videoId":"6-8E4Nirh9s","official":true,"thumbnail":"https://i.ytimg.com/vi/6-8E4Nirh9s/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id":"axel-f","title":"Axel F","artist":"Crazy Frog","album":"","videoId":"k85mRPqvMbE","official":true,"thumbnail":"https://i.ytimg.com/vi/k85mRPqvMbE/mqdefault.jpg","playlists":["rave-exe"],"anime":""},
    {"id": "sun-will-never-settle", "title": "The Sun Will Never Settle", "artist": "Kingfishr", "album": "", "videoId": "j9W5YnrtGlc", "official": true, "thumbnail": "https://i.ytimg.com/vi/j9W5YnrtGlc/mqdefault.jpg", "playlists": ["for-aishal"], "anime": ""},
    {"id": "double-take", "title": "Double Take", "artist": "Dhruv", "album": "", "videoId": "uQiF1yOnzDg", "official": true, "thumbnail": "https://i.ytimg.com/vi/uQiF1yOnzDg/mqdefault.jpg", "playlists": ["for-aishal"], "anime": ""},
    {"id": "the-pool", "title": "The Pool", "artist": "Stephen Sanchez", "album": "", "videoId": "xx-Xqmmzlk4", "official": true, "thumbnail": "https://i.ytimg.com/vi/xx-Xqmmzlk4/mqdefault.jpg", "playlists": ["for-aishal"], "anime": ""},
    {"id": "heaven-is-a-place-on-earth", "title": "Heaven Is a Place on Earth", "artist": "Belinda Carlisle", "album": "", "videoId": "NOGEyBeoBGM", "official": true, "thumbnail": "https://i.ytimg.com/vi/NOGEyBeoBGM/mqdefault.jpg", "playlists": ["for-aishal"], "anime": ""},
    {"id": "somewhere-only-we-know", "title": "Somewhere Only We Know", "artist": "Keane", "album": "", "videoId": "Oextk-If8HQ", "official": true, "thumbnail": "https://i.ytimg.com/vi/Oextk-If8HQ/mqdefault.jpg", "playlists": ["for-aishal"], "anime": ""}
  ],
  playlists: [
    {
      "id": "sad-hours",
      "code": "01",
      "title": "SAD HOURS",
      "jp": "哀しい時間",
      "blurb": "Heartbreak, late nights and soft indie.",
      "collections": [
        {
          "id": "sad",
          "title": "",
          "jp": "",
          "tracks": [ "mystery-of-love", "idol-bts", "sweater-weather", "be-alright", "idol-en", "idol-ja", "harvey", "lovers-rock", "sailor-song", "fell-in-october", "someone-you-loved", "partys-over", "another-love", "heather", "drivers-license", "glimpse-of-us", "slow-dancing", "night-we-met", "somebody-else", "apocalypse", "space-song", "no-1-party-anthem", "line-without-a-hook", "ghost-of-you", "i-wanna-be-yours", "freaks", "washing-machine-heart", "liability", "skinny-love", "let-her-go", "before-you-go", "ocean-eyes" ]
        }
      ]
    },
    {
      "id": "anime-transmissions",
      "code": "02",
      "title": "ANIME TRANSMISSIONS",
      "jp": "アニメ受信",
      "blurb": "Openings, endings and scores from four series.",
      "collections": [
        {
          "id": "evangelion",
          "title": "Neon Genesis Evangelion",
          "jp": "新世紀エヴァンゲリオン",
          "tracks": [ "cruel-angel", "fly-me", "one-last-kiss", "beautiful-world", "komm-susser-tod", "thanatos", "rei-i", "decisive-battle" ]
        },
        {
          "id": "naruto",
          "title": "Naruto",
          "jp": "ナルト",
          "tracks": [ "go", "blue-bird", "silhouette", "haruka-kanata", "sign", "wind", "sadness-and-sorrow", "samidare", "girei", "fighting-spirit" ]
        },
        {
          "id": "attack-on-titan",
          "title": "Attack on Titan",
          "jp": "進撃の巨人",
          "tracks": [ "guren-no-yumiya", "shinzou", "the-rumbling", "my-war", "zankoku-na-sekai", "akuma-no-ko", "call-of-silence", "vogel-im-kafig", "youseebiggirl", "attack-on-titan" ]
        },
        {
          "id": "chainsaw-man",
          "title": "Chainsaw Man",
          "jp": "チェンソーマン",
          "tracks": [ "kick-back", "chainsaw-blood", "hawatari", "fight-song", "chu-tayousei", "iris-out", "jane-doe", "edge-of-chainsaw" ]
        }
      ]
    },
    {
      "id": "japanese-archive",
      "code": "03",
      "title": "JAPANESE ARCHIVE",
      "jp": "邦楽保管庫",
      "blurb": "J-pop, indie, alternative and anime songs.",
      "collections": [
        {
          "id": "jp",
          "title": "",
          "jp": "",
          "tracks": [ "idol-ja", "yoru-ni-kakeru", "gunjo", "lemon", "pretender", "shinunoga-e-wa", "mayonaka-no-door", "plastic-love", "night-dancer", "odoriko", "kaiju-no-hanauta", "dry-flower", "unravel", "gurenge", "kaikai-kitan", "nandemonaiya", "zenzenzense", "marigold", "show", "usseewa", "first-love", "blue-bird", "cruel-angel" ]
        }
      ]
    },
    {
      "id": "rave-exe",
      "code": "04",
      "title": "RAVE.exe",
      "jp": "起動",
      "blurb": "Eurodance, rave and internet-era classics.",
      "collections": [
        {
          "id": "rave",
          "title": "",
          "jp": "",
          "tracks": [ "daddy-dj", "all-i-ever-wanted", "dota", "krushsexx-1", "krushsexx-2", "better-off-alone", "blue", "sandstorm", "boom-boom", "castles-in-the-sky", "everytime-we-touch", "now-youre-gone", "around-the-world", "what-is-love", "rhythm-is-a-dancer", "freed-from-desire", "children", "the-nights", "levels", "stereo-love", "caramelldansen", "axel-f" ]
        }
      ]
    },
    {
      "id": "for-aishal",
      "code": "05",
      "title": "FOR AISHAL",
      "jp": "アイシャルへ",
      "blurb": "Songs for my friend Aishal.",
      "collections": [
        {
          "id": "main",
          "title": "",
          "jp": "",
          "tracks": [
            "sun-will-never-settle",
            "double-take",
            "the-pool",
            "heaven-is-a-place-on-earth",
            "somewhere-only-we-know"
          ]
        }
      ]
    }
  ],
  log: [],
};
