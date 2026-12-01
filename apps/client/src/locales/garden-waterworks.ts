import {waterworksCopy} from '../../../../packages/content/src/garden-waterworks';
const copy={
 boat:['Paper boat waterway','紙舟の水路','Open the sluices. Boats sail along the cleared waterway to their pond.','水門を開くと紙舟が水路を進み、池に到着します。'],
 train:['Seedling freight train','苗木の貨物列車','Clear the seedling clamps. Empty wagons fold away and the next wagons move forward.','苗木の留め具を壊すと空の貨車が外れ、後ろの貨車が前へ進みます。'],
 dome:['Glass greenhouse dome','ガラス温室ドーム','Break each glass section, then collect the visible seedling specimens inside.','ガラスの区画を開き、中に見える新芽の標本も集めましょう。'],
 lens:['Droplet lens','しずくレンズ','Hits split light toward two receivers. Breaking the lens opens a straight volley.','レンズをたたくと光が二方向へ進みます。壊れるとまっすぐな光路が開きます。'],
 pearl:['Pearl staircase fountain','真珠の階段噴水','Send pearls into bowls. Two pearls or a broken bowl spill into the next tier.','真珠を受け皿に送りましょう。二粒たまるか皿が壊れると次の段へ流れます。'],
 sponge:['Sea sponge','海綿スポンジ','Squeeze out the visible stored drops. Clear the dry sponge and every new puddle.','中に見えるしずくを絞り出し、乾いた海綿と水たまりを片づけましょう。'],
 wheel:['Ice waterwheel','氷の水車','Break any ice paddle to turn the wheel. Collect the central axle after all paddles.','どの氷の羽根も攻撃できます。羽根を壊して回し、最後に中央の軸を集めましょう。'],
 window:['Stained-glass window','ステンドグラス窓','Any match color works. Clear the bottom row and the remaining sash descends.','どの色のマッチでも有効です。下の列が空くと残った窓枠が降ります。'],
 chestnut:['Rolling chestnuts','転がる栗','Open the burr. The nut rolls down into a blocker; collect it with one more hit.','いがを開くと栗が下へ転がり障害物をたたきます。止まった栗も集めましょう。'],
 ants:['Ant stepping path','アリの運び道','Hit the anthill to carry visible soil cargo to the work pad. Clear it for the next load.','巣をたたくと見えている土荷物を作業台へ運びます。壊すと次の荷物が来ます。'],
} as const;
export const waterworksEntries=(Object.keys(waterworksCopy) as (keyof typeof waterworksCopy)[]).flatMap(k=>[[waterworksCopy[k][0],[copy[k][0],copy[k][1]]],[waterworksCopy[k][1],[copy[k][2],copy[k][3]]]] as const);
