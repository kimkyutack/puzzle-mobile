import {craftCopy} from '../../../../packages/content/src/garden-craft';
const copy={
 snail:['Snail moving house','カタツムリのお引っ越し','Clear leaf covers to guide the snail out. Clear its shiny trail with matches or items.','葉の包みを片づけて出口へ案内しましょう。残ったぬめりもマッチやアイテムで消せます。'],
 bees:['Bee waystation','ハチの中継所','Hit the station to carry honey. Fill both cup slots, then collect the cups and empty station.','中継所をたたいてはちみつを運びます。受けを満たし、受けと空の中継所を集めましょう。'],
 apple:['Apple bough','リンゴの枝','Harvest the visible apples into the bottom exit. Fold away the empty bough last.','見えているリンゴを下の出口に落とし、最後に空の枝も片づけましょう。'],
 lotus:['Lotus seed head','ハスの種房','Send the visible seeds into the waiting planters. Hit the sprouted lotus leaves again to collect them.','種を待っている鉢に送り、育ったハスの葉をもう一度たたいて集めましょう。'],
 crane:['Magnetic crane','磁石クレーン','Clear the work pad load. The magnet brings the next wall block onto that same pad.','作業台の荷物を壊すと、磁石が壁の次の石を同じ作業台に運びます。'],
 ribbon:['Ribbon spool','リボンの糸巻き','Hit any ribbon or the spool to wind it in. Collect the empty spool after all ribbons.','どのリボンや糸巻きをたたいても巻き取れます。最後に空の糸巻きを集めましょう。'],
 gears:['Interlocked gears','かみ合う歯車','Hit the mechanism to eject its pins. Collect the three separated gears afterwards.','仕組みをたたいてピンを外し、分かれた三つの歯車も集めましょう。'],
 printer:['Garden printing press','庭の印刷機','Stamp leaves onto the visible sheets. Finished sheets roll out and the next ones slide forward.','紙に葉を印刷しましょう。完成した紙が巻き取られ、次の紙が前へ進みます。'],
 fan:['Wind tunnel','送風トンネル','The fan pushes and hits the end parcel. The next parcels move into the cleared space.','送風機が端の荷物を押してたたきます。空いた場所へ後ろの荷物が進みます。'],
 music:['Garden music box','庭のオルゴール','Mechanical birds unlock the visible padlocks in order. Collect open locks and the empty music box.','金属の鳥が見えている錠を順に開きます。開いた錠と空のオルゴールを集めましょう。'],
} as const;
export const craftEntries=(Object.keys(craftCopy) as (keyof typeof craftCopy)[]).flatMap(k=>[[craftCopy[k][0],[copy[k][0],copy[k][1]]],[craftCopy[k][1],[copy[k][2],copy[k][3]]]] as const);
