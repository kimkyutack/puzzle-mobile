import {landmarkCopy} from '../../../../packages/content/src/garden-landmarks';
const copy={
 turtle:['Turtle fountain plaza','カメの噴水広場','Open the basins to connect water to the turtle. Collect the opened fountain last.','水受けを開いてカメに水を集め、最後に開いた噴水を集めましょう。'],
 bells:['Garden bell tower','庭の鐘楼','Release braces to lower the bells. A falling bell strikes its row. Collect every remaining bell.','留め具を外すと鐘が下がり、横一列をたたきます。残りの鐘も集めましょう。'],
 lift:['Garden lift','昇降花壇','Clear flower stones on the current floor. The platform descends to the next visible stop.','今の階の花の石を壊すと足場が下がります。次の階も片づけましょう。'],
 solar:['Sunflower reflector','ヒマワリ反射板','Unfold mirrors to remove distant shades. Collect the opened center after every shade is gone.','反射板を開いて離れた日よけを取り除き、最後に中心を集めましょう。'],
 arch:['Grape vine arch','ブドウのアーチ','Clear vines to collapse arch stones and open real passages. Collect the remaining arch.','つるを片づけるとアーチの石が崩れて通路が開きます。残りのアーチも集めましょう。'],
 drawer:['Sliding garden drawer','庭のスライド引き出し','Pull out and fold the drawer. Collect the two wooden tool models visible inside.','引き出しを引いて折りたたみ、中に見えていた二つの木の模型を集めましょう。'],
 waterfall:['Waterfall cliff','滝の崖','Break the upper dam to open lower covers with water. Keep your remaining moves for the lower crystals.','上の堤を壊して下のふたに水を流し、残りの手数で下の水晶を集めましょう。'],
 bottle:['Bottle garden','ボトルガーデン','Open the cork seal to lower the soil shelf. Collect both crystal sprouts and the empty bottle.','瓶口の封を開くと土の棚が下がります。二つの水晶の芽と空の瓶を集めましょう。'],
 airship:['Starlight airship','星明かりの飛行船','Cut the mooring ropes to raise the airship. Collect both cargo pods after they land.','係留ロープを切って飛行船を浮かべ、下ろした二つの荷物も集めましょう。'],
 clock:['Season garden clock','四季の庭時計','Clear ice, sprouts, fruit and leaves in any order. Collect the center after all four sectors open.','氷・芽・実・落ち葉を好きな順番で片づけ、四つの区画が開いたら中心を集めましょう。'],
};
export const landmarkEntries=(Object.keys(landmarkCopy) as (keyof typeof landmarkCopy)[]).flatMap(k=>[[landmarkCopy[k][0],[copy[k][0],copy[k][1]]],[landmarkCopy[k][1],[copy[k][2],copy[k][3]]]] as const);
