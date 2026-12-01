import {foundryCopy} from '../../../../packages/content/src/garden-foundry';
const copy={
 spinner:[['Acorn spinner','どんぐりのこま'],['Hit the spinner with matches of 3 or more or tools. It bounces into a blocker, then turns to its next direction.','3個以上のマッチやアイテムでこまをたたきましょう。障害物に跳ね返り、次の方向を向きます。']],
 marbles:[['Marble dispenser','ビー玉の分配機'],['Hit the dispenser to fill its tray. Three marbles drop together and strike a row of blockers.','分配機をたたいて受け皿を満たしましょう。ビー玉が3個集まると落下して障害物の列をたたきます。']],
 balloon:[['Balloon basket','風船のかご'],['Untie the knots and send the basket upward. Matches and tools lift it one cell at a time.','結び目をほどき、かごを上へ送りましょう。マッチやアイテムで1マスずつ持ち上がります。']],
 domino:[['Ceramic domino','陶器のドミノ'],['Match 3 or more next to a domino, or use tools. Each toppled piece strikes the next connected domino.','ドミノの隣で3個以上そろえるか、アイテムでたたきましょう。倒れた駒が次につながる駒をたたきます。']],
 sand:[['Sandcastle support','砂のお城の土台'],['Break a support to collapse its connected sandcastles. Clear the remaining rubble with matches and tools.','土台を壊すとつながった砂のお城が崩れます。残った砂の山もマッチやアイテムで片づけましょう。']],
 post:[['Postal sorter','郵便の仕分け機'],['Hit the sorter to send a letter to a remaining mailbox. Break opened mailboxes once more to collect them.','仕分け機をたたくと残っているポストに手紙が飛びます。開いたポストをもう一度壊して集めましょう。']],
 cart:[['Honey cart','はちみつの荷車'],['Hit the cart to open the path. Clear its revealed honey trail with matches and tools.','荷車をたたいて道を開きましょう。通った跡のはちみつもマッチやアイテムで片づけます。']],
 bridge:[['Folding wooden bridge','折りたたみ木橋'],['Hit the latches to unfold the bridge. Tiles fall into the opened spaces so you can reach the next area.','留め具をたたいて橋を広げましょう。開いた場所にタイルが落ち、次の区画へ進めます。']],
 cannon:[['Compass cannon','コンパス砲'],['Hit the cannon to strike the first blocker in its marked direction. Open the front row to reach the back.','大砲をたたくと矢印の先の最初の障害物を攻撃します。手前の列を開いて奥へ進みましょう。']],
 press:[['Leaf press','落ち葉の圧縮機'],['Hit the press to make a leaf bale. It drops onto a blocker; break the final bale to finish.','圧縮機をたたいて落ち葉を束ねましょう。束が障害物に落下し、最後の束を壊すと完了です。']],
} as const;
export const foundryEntries=(Object.keys(foundryCopy) as (keyof typeof foundryCopy)[]).flatMap(kind=>[
 [foundryCopy[kind][0],copy[kind][0]],[foundryCopy[kind][1],copy[kind][1]],
] as const);
