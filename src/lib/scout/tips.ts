import type { Race } from "../engine/types";
import type { Text } from "./types";

// 빌드별 상황 팁.
// - late: 정찰하지 못한 채 이 빌드에 당했을 때의 긴급 대처. 키 = 내 종족.
//         여기에 키가 있는 종족이 곧 "이 빌드를 만날 수 있는 매치업"이다.
// - exposed: 내가 이 빌드를 쓰다가 상대에게 정찰당했을 때.

export interface BuildTips {
  late: Partial<Record<Race, Text>>;
  exposed: Text;
}

const x = (ko: string, en: string): Text => ({ ko, en });

export const TIPS: Record<string, BuildTips> = {
  // ── 테란 ────────────────────────────────────────────────
  t_111: {
    late: {
      terran: x("전차에 자리를 내줬다면 정면으로 들어가지 말고, 내 전차와 바이킹으로 시야 싸움부터 이기세요.", "If their Tanks are set up, do not charge; win the vision war with your own Tanks and Vikings."),
      protoss: x("견제에 일꾼이 줄었다면 공격을 미루고 시간 증폭을 탐사정에 돌려 경제부터 복구하세요.", "If harassment cost you Probes, delay attacks and Chrono Probes back first."),
      zerg: x("사신과 화염차에 일벌레를 잃었다면 여왕을 더 뽑아 막고, 그동안 일벌레를 다시 채우세요.", "If you lost Drones to Reapers or Hellions, add Queens and re-drone behind them."),
    },
    exposed: x("숨길 것이 없는 빌드입니다. 우주공항 첫 유닛만 가려도 상대는 밴시·해방선·밤까마귀를 모두 대비해야 합니다.", "Nothing to hide. Just conceal the first Starport unit so they must prepare for everything."),
  },
  t_3cc_banshee: {
    late: {
      zerg: x("은폐 밴시가 이미 왔다면 일벌레를 빼고, 감시 군주와 포자 촉수가 준비될 때까지 여왕을 뭉쳐 두세요.", "Cloaked Banshee already in? Pull Drones and group Queens until an Overseer or Spores arrive."),
    },
    exposed: x("세 번째 사령부를 들키면 바퀴·맹독충이 옵니다. 벙커와 전차를 먼저 확보하고 사령부는 본진 안에서 지으세요.", "A scouted third CC invites Roach or Baneling attacks: get a Bunker and Tank, and build the CC inside your main."),
  },
  t_211: {
    late: {
      protoss: x("의료선이 이미 내렸다면 일꾼부터 빼고, 충전소 옆에서 추적자로 의료선을 노리세요.", "If the drop has landed, evacuate Probes and target Medivacs with Stalkers near Batteries."),
      zerg: x("의료선이 떨어진 곳에서 저글링을 조금씩 넣지 마세요. 여왕과 맹독충을 모아 한 번에 덮치세요.", "Do not trickle Zerglings into the drop. Gather Queens and Banelings and hit at once."),
    },
    exposed: x("견제 경로에 수비가 깔립니다. 의료선을 보여만 주고 정면을 찌르거나, 세 번째 사령부를 앞당기세요.", "They will guard drop paths: show the Medivacs and hit the front, or take an earlier third CC."),
  },
  t_marine_tank: {
    late: {
      terran: x("앞마당 앞이 전차에 잠겼다면 언덕 위에서 버티며 바이킹으로 제공권을 잡고, 의료선으로 빈 본진을 치세요.", "If sieged at your natural, hold the high ground, win the air and drop their empty main."),
      protoss: x("공성 모드가 끝났다면 정면 돌진 대신 차원 분광기로 불멸자·광전사를 전차 위에 내리세요.", "If Tanks are sieged, drop Immortals and Zealots on them by Warp Prism instead of charging."),
      zerg: x("포위당하기 전 이동 중에 덮치는 것이 최선입니다. 늦었다면 여러 방향에서 동시에 들어가세요.", "Best to catch them on the move. If too late, engage from several angles at once."),
    },
    exposed: x("진출로에서 요격당하기 쉽습니다. 공성 모드로 조금씩 전진하거나, 공격을 미루고 세 번째 기지를 가져가세요.", "You risk being caught en route: leapfrog Tanks, or delay and take a third base."),
  },
  t_3reaper: {
    late: {
      terran: x("일꾼 줄이 털렸다면 해병을 뭉쳐 두고 화염차나 사이클론을 뽑으세요. 지게로봇으로 자원을 복구합니다.", "Group Marines, make a Hellion or Cyclone, and recover income with MULEs."),
      protoss: x("탐사정을 뭉쳐 피하면서 추적자와 충전소로 사신을 한 기씩 끊으세요. 쫓아다니면 손해입니다.", "Keep Probes together and pick off Reapers with Stalkers near a Battery; do not chase."),
    },
    exposed: x("피해를 못 주면 앞마당이 늦은 만큼 집니다. 사신을 두 기에서 끊고 곧바로 사령부를 지으세요.", "Without damage your late natural hurts. Stop at two Reapers and drop the CC at once."),
  },
  t_bc: {
    late: {
      terran: x("전투순양함이 일꾼 줄에 있다면 건설로봇을 빼고, 바이킹을 모을 때까지 해병을 흩어서 싸우세요.", "Evacuate SCVs and fight with spread Marines until Vikings are grouped."),
      zerg: x("일벌레를 빼고 여왕을 모아 수혈로 버티세요. 전투순양함 하나에 끌려다니지 말고 상대 앞마당을 역습해도 좋습니다.", "Pull Drones, group Queens with Transfuse, and consider counterattacking their thin natural."),
    },
    exposed: x("대공이 준비된 곳에 들어가지 마세요. 전투순양함은 수비와 압박용으로 살려 두고 기지를 늘리세요.", "Do not fly into prepared anti-air. Keep the Battlecruiser alive as a threat and expand."),
  },
  t_3rax: {
    late: {
      protoss: x("앞마당을 포기하더라도 언덕 위에서 싸우세요. 탐사정까지 동원하고 충전소로 입구를 막으면 버틸 수 있습니다.", "Give up the natural if needed; fight on the ramp with Probes and Batteries."),
      zerg: x("앞마당이 밀리면 본진으로 물러나 가시 촉수와 여왕을 모으고, 일벌레와 저글링으로 동시에 감싸세요.", "Fall back, add Spine Crawlers and Queens, then surround with Drones and Zerglings together."),
    },
    exposed: x("상대가 수비 건물을 늘리면 들어가지 마세요. 벙커로 압박하는 척하며 사령부를 짓고 가스를 시작하세요.", "If they add static defense, do not commit. Fake pressure while you drop a CC and take gas."),
  },
  t_proxy_reaper: {
    late: {
      terran: x("건설로봇을 뭉쳐 두고 해병을 벙커에 넣으세요. 두 번째 가스를 늘려 화염차가 나오면 흐름이 넘어옵니다.", "Clump SCVs, bunker your Marines, and turn it around with the first Hellion."),
      zerg: x("일벌레를 뭉치고 여왕 두 기를 먼저 뽑으세요. 저글링 발업이 끝나면 사신이 더는 버티지 못합니다.", "Clump Drones and get two Queens first; Reapers fall off once Zergling speed finishes."),
    },
    exposed: x("사신을 멈추고 전진 병영을 띄워 돌아오세요. 가스가 많으니 군수공장을 앞당겨 정상 운영으로 전환합니다.", "Stop Reapers and lift the Barracks home; your extra gas makes a fast Factory easy."),
  },
  t_proxy_marauder: {
    late: {
      protoss: x("앞마당 연결체가 위험하면 취소하고 언덕 위로 모이세요. 충전소와 추적자를 쌓고 공허 포격기나 불멸자를 준비합니다.", "Cancel the natural if it is lost, hold the ramp with Batteries, and tech to a Void Ray or Immortal."),
    },
    exposed: x("병영을 띄워 돌아오고 앞마당부터 지으세요. 이미 만든 불곰은 상대가 욕심내지 못하게 눈앞에 세워 두세요.", "Lift the Barracks home and expand; use the Marauders you have to keep them honest."),
  },

  // ── 프로토스 ──────────────────────────────────────────────
  p_robo: {
    late: {
      terran: x("불멸자가 쌓였다면 전차·불곰 비중을 낮추고 해병을 늘리세요. 의료선 견제로 병력을 갈라 놓습니다.", "If Immortals have stacked up, shift from Tanks and Marauders to Marines and split them with drops."),
      protoss: x("불멸자 수에서 밀리면 정면을 피하고 점멸 추적자나 공중 유닛으로 옆을 파고드세요.", "Behind on Immortals? Avoid the front and flank with Blink Stalkers or air."),
    },
    exposed: x("상성으로 공중이나 경장갑 유닛이 나올 수 있습니다. 관측선으로 상대 테크를 보며 다음 기술을 정하세요.", "Expect air or light units; use an Observer to pick your next tech."),
  },
  p_oracle: {
    late: {
      terran: x("건설로봇을 바로 빼고 해병을 일꾼 줄에 모으세요. 포탑 하나와 해병 몇 기면 예언자는 오래 못 버팁니다.", "Pull SCVs and gather Marines at the mineral line; one Turret plus Marines ends it."),
      zerg: x("일벌레를 빼고 여왕을 일꾼 줄에 두세요. 포자 촉수를 기지마다 하나씩 지으며 복구합니다.", "Pull Drones, station Queens, and add one Spore per base while recovering."),
    },
    exposed: x("상대가 대공을 갖췄다면 예언자를 던지지 마세요. 정찰과 정지장 수호물용으로 살려 두고 기지를 늘립니다.", "If anti-air is ready, do not throw the Oracle away; scout, lay Stasis Wards and expand."),
  },
  p_blink: {
    late: {
      terran: x("본진에 들어온 추적자를 쫓지 말고 입구와 생산 건물 사이에 뭉치세요. 충격탄 불곰이 나오면 도망가지 못합니다.", "Do not chase; hold together by production. Concussive Marauders stop the escape."),
      protoss: x("충전소를 본진에도 짓고 불멸자를 뽑으세요. 추적자끼리 싸울 때는 충전소 옆에서만 교전합니다.", "Add main-base Batteries and an Immortal; only fight Stalker wars next to Batteries."),
    },
    exposed: x("상대가 언덕 끝에 병력을 세웠다면 위협만 하세요. 추적자로 맵을 잡은 채 세 번째 연결체를 가져갑니다.", "If the ledge is guarded, only threaten; hold map control and take a third Nexus."),
  },
  p_charge: {
    late: {
      terran: x("광전사가 붙으면 멈춰 싸우지 말고 물러나며 쏘세요. 화염기갑병이나 지뢰를 앞에 두면 안정됩니다.", "Kite back when Zealots connect; Hellbats or Widow Mines in front stabilize it."),
    },
    exposed: x("돌진이 끝나기 전에 찔립니다. 세 번째 연결체를 조금 늦추고 충전소와 파수기를 먼저 갖추세요.", "They will hit before Charge is done: delay the third slightly and get Batteries and a Sentry."),
  },
  p_glaive: {
    late: {
      zerg: x("사도가 일벌레를 잡고 있다면 일벌레를 다른 기지로 옮기고, 바퀴와 여왕을 한곳에 모아 싸우세요.", "Transfer Drones to another base and fight with grouped Roaches and Queens."),
    },
    exposed: x("바퀴가 이미 보이면 공격을 접으세요. 황혼 의회가 있으니 암흑 성소나 점멸로 자연스럽게 넘어갑니다.", "If Roaches are out, call it off; your Twilight Council leads naturally into DTs or Blink."),
  },
  p_dt: {
    late: {
      terran: x("궤도 사령부 스캔으로 먼저 잡고, 공학 연구소와 포탑을 바로 올리세요. 지게로봇 대신 스캔 마나를 남깁니다.", "Scan and kill first, then rush an Engineering Bay and Turrets; save Orbital energy for scans."),
      protoss: x("관측선이나 제련소·광자포를 바로 시작하세요. 완성 전까지 일꾼을 옮겨 다니며 시간을 법니다.", "Start an Observer or Forge and Cannon at once, moving Probes between bases to buy time."),
      zerg: x("포자 촉수를 기지마다 바로 짓고 번식지가 있으면 감시 군주를 변태하세요. 그동안 일벌레는 빼 두세요.", "Drop Spores at each base and morph an Overseer if you have Lair; keep Drones away meanwhile."),
    },
    exposed: x("탐지기가 준비되면 피해를 주기 어렵습니다. 암흑 기사는 집정관으로 합치거나 맵을 잡는 데 쓰고 앞마당을 지으세요.", "Against detection, merge into Archons or hold the map with DTs, and expand immediately."),
  },
  p_4gate: {
    late: {
      terran: x("앞마당에서 물러나 입구를 막고 벙커를 언덕 위에 지으세요. 전진 수정탑을 끊으면 증원이 멈춥니다.", "Fall back, wall the ramp with Bunkers up top, and snipe the forward Pylon."),
      protoss: x("언덕 위에서 충전소로 버티세요. 파수기가 있다면 역장으로 입구를 끊고 불멸자가 나올 때까지 시간을 법니다.", "Hold the high ground with Batteries; Force Field the ramp until an Immortal is out."),
      zerg: x("앞마당에 가시 촉수와 여왕을 모으고, 바퀴가 나올 때까지 저글링을 정면으로 보내지 마세요.", "Mass Spines and Queens at the natural and do not feed Zerglings before Roaches."),
    },
    exposed: x("상대가 충전소나 벙커를 늘렸다면 공격하지 마세요. 추적자로 입구를 막아 둔 채 곧바로 연결체를 짓습니다.", "If they add Batteries or Bunkers, do not attack: contain with Stalkers and build a Nexus."),
  },
  p_cannon: {
    late: {
      terran: x("광자포가 완성됐다면 일꾼을 더 버리지 마세요. 건물을 띄우고 전차나 사거리 밖 화력으로 걷어냅니다.", "Once Cannons finish, stop losing SCVs. Lift buildings and clear them with Tanks."),
      protoss: x("완성된 광자포는 무시하고 다음 수정탑을 막으세요. 불멸자나 공허 포격기가 나오면 정리할 수 있습니다.", "Ignore finished Cannons, stop the next Pylon, then clear with an Immortal or Void Ray."),
      zerg: x("앞마당이 막혔다면 취소하고 다른 곳에 펴세요. 바퀴와 궤멸충의 담즙으로 광자포를 밀어냅니다.", "Cancel a blocked natural and expand elsewhere; Roach Ravager biles clear the Cannons."),
    },
    exposed: x("일꾼이 일찍 나왔다면 광자포를 더 짓지 마세요. 관문과 가스를 서두르고 연결체로 전환합니다.", "If workers respond early, stop adding Cannons and transition to Gateway, gas and a Nexus."),
  },
  p_proxy_void: {
    late: {
      terran: x("해병을 계속 늘리며 벙커 뒤에서 싸우세요. 충전소 근처로 따라가지 말고 바이킹이나 사이클론을 뽑습니다.", "Keep adding Marines behind Bunkers, never chase to their Batteries, and add a Viking or Cyclone."),
      protoss: x("추적자를 모으고 충전소 옆에서만 싸우세요. 내 우주관문이나 점멸이 나올 때까지 수비가 우선입니다.", "Group Stalkers and fight only at your Batteries until your own Stargate or Blink is ready."),
    },
    exposed: x("우주관문을 들키면 본대로 대공이 모입니다. 공허 포격기 한두 기로 압박만 하고 앞마당을 지으세요.", "Once found, keep one or two Void Rays as pressure and build your natural."),
  },
  p_proxy_robo: {
    late: {
      terran: x("벙커를 언덕 위에 두고 해병 위주로 싸우세요. 전차보다 해병이 불멸자에 강합니다.", "Bunker on the high ground and rely on Marines, which beat Immortals better than Tanks do."),
      protoss: x("앞마당을 미루고 충전소를 겹쳐 지으세요. 내 불멸자나 공허 포격기가 나올 때까지 언덕을 지킵니다.", "Delay the natural, stack Batteries and hold the ramp until your own Immortal or Void Ray."),
    },
    exposed: x("로봇공학 시설은 계속 쓸 수 있습니다. 관측선이나 차원 분광기로 바꿔 뽑으며 앞마당을 가져가세요.", "The Robo is still useful: switch to an Observer or Warp Prism and take your natural."),
  },
  p_2gate_stargate: {
    late: {
      protoss: x("사도에 탐사정을 잃었다면 추적자를 일꾼 줄에 두고 충전소를 지으세요. 예언자까지 이어지니 대공을 먼저 갖춥니다.", "If Adepts hurt you, station Stalkers and Batteries at the mineral line; an Oracle is next."),
    },
    exposed: x("우주관문을 봤다면 추적자가 늘어납니다. 예언자는 한 기로 끊고 앞마당과 로봇공학 시설로 넘어가세요.", "They will add Stalkers: stop at one Oracle and move to a natural and Robo."),
  },

  // ── 저그 ────────────────────────────────────────────────
  z_3hatch: {
    late: {
      terran: x("저그가 이미 배를 불렸다면 무리한 공격보다 의료선으로 여러 곳을 흔들며 세 번째 사령부를 따라가세요.", "If they droned freely, multi-prong with Medivacs and match with your third CC."),
      protoss: x("정면 승부 대신 예언자나 차원 분광기로 일벌레를 줄이고, 세 번째 연결체를 서두르세요.", "Trim Drones with Oracles or a Warp Prism and hurry your third Nexus."),
      zerg: x("경제가 밀리면 바퀴를 먼저 갖춰 세 번째 부화장을 압박하고, 성공하지 못하면 바로 일벌레를 늘리세요.", "If behind, pressure the third with earlier Roaches; if it fails, drone right away."),
    },
    exposed: x("욕심이 보이면 압박이 옵니다. 대군주로 진출로를 보고, 병력이 출발할 때 애벌레를 저글링·바퀴로 돌리세요.", "Greed invites pressure: watch attack paths and switch larvae to army when they move out."),
  },
  z_bane_bust: {
    late: {
      terran: x("입구가 뚫렸다면 해병을 흩으며 본진 언덕으로 물러나세요. 건설로봇으로 입구를 막고 화염차를 뽑습니다.", "If the wall breaks, split Marines back up the ramp, block with SCVs and make Hellions."),
      protoss: x("앞마당이 뚫리면 언덕에 역장이나 광전사를 세워 막으세요. 탐사정은 본진으로 대피시킵니다.", "Hold the ramp with Force Fields or Zealots and evacuate Probes to the main."),
    },
    exposed: x("입구가 두꺼워졌다면 들이받지 마세요. 맹독충은 수비로 남기고 세 번째 부화장에 일벌레를 채우세요.", "If the wall thickens, do not bust; keep Banelings for defense and saturate your third."),
  },
  z_2base_muta: {
    late: {
      terran: x("뮤탈리스크가 왔다면 기지마다 포탑을 두 개씩 짓고 해병을 나눠 두세요. 토르나 해방선이 나오면 안정됩니다.", "Two Turrets per base and split Marines; a Thor or Liberators stabilize it."),
      zerg: x("여왕과 포자 촉수로 버티면서 히드라리스크나 내 뮤탈리스크로 넘어가세요. 상대 지상이 약할 때 바퀴로 역습해도 됩니다.", "Hold with Queens and Spores, tech to Hydras or Mutas, or counter with Roaches while their ground is thin."),
    },
    exposed: x("상대가 대공을 늘렸다면 뮤탈리스크 수를 줄이세요. 견제로 묶어 두고 세 번째 부화장과 지상군을 늘립니다.", "Against heavy anti-air, make fewer Mutas; pin them while adding a third and ground army."),
  },
  z_2base_ravager: {
    late: {
      terran: x("벙커가 담즙에 깨지면 수리를 멈추고 해병을 빼세요. 본진 언덕에서 전차와 밴시로 맞섭니다.", "When biles break Bunkers, unload and retreat to the ramp behind Tanks or a Banshee."),
      protoss: x("담즙이 충전소를 노리면 병력을 뒤로 물리세요. 불멸자나 공허 포격기 한 기가 나올 때까지 시간을 법니다.", "Back off when biles target Batteries and stall for an Immortal or Void Ray."),
      zerg: x("앞마당을 지키기 어렵다면 본진에서 바퀴를 모으고 가시 촉수를 늘리세요. 저글링만으로 싸우면 집니다.", "If the natural is falling, mass Roaches and Spines in the main; Zerglings alone will lose."),
    },
    exposed: x("상대가 수비를 늘리면 담즙으로 건물만 깎으세요. 그 뒤에서 번식지와 세 번째 부화장을 짓습니다.", "If they turtle, chip buildings with biles while adding Lair and a third Hatchery."),
  },
  z_12pool: {
    late: {
      terran: x("입구를 건물로 닫고 건설로봇을 뭉쳐 싸우세요. 저글링을 따라다니지 말고 해병을 지키는 것이 먼저입니다.", "Close the wall, fight with clumped SCVs, and protect the Marine instead of chasing."),
      protoss: x("연결체 옆 미네랄 뒤로 탐사정을 모아 싸우세요. 첫 광전사가 입구에 설 때까지만 버티면 됩니다.", "Fight with Probes against the mineral line and hold until the first Zealot blocks."),
      zerg: x("일벌레를 뭉쳐 싸우면서 산란못과 여왕을 지키세요. 앞마당은 취소해도 본진만 버티면 할 만합니다.", "Fight with clumped Drones and protect the Pool and Queen; the main matters more than the natural."),
    },
    exposed: x("입구가 막혔다면 저글링을 던지지 마세요. 상대를 묶어 둔 채 앞마당과 일벌레를 바로 늘립니다.", "If they walled, do not throw Zerglings away; keep them pinned and expand and drone."),
  },
  z_1base_bane: {
    late: {
      terran: x("입구가 터졌다면 해병을 흩어 뒤로 물리고 건설로봇을 길목에 세우세요. 맹독충이 없어지면 저글링만 남습니다.", "Split Marines back and block with SCVs; once Banelings are spent only Zerglings remain."),
      zerg: x("저글링을 흩고 여왕을 입구에 세우세요. 일벌레는 반대편 미네랄로 피하고 가시 촉수를 하나 추가합니다.", "Split Zerglings, plug the ramp with a Queen, move Drones away and add a Spine."),
    },
    exposed: x("상대가 준비했다면 더 투자하지 마세요. 맹독충 몇 기로 수비하면서 앞마당을 곧바로 펴세요.", "Stop investing: defend with a few Banelings and expand immediately."),
  },
  z_pool_roach: {
    late: {
      terran: x("앞마당 사령부를 띄우고 언덕 위 벙커에서 버티세요. 불곰과 전차, 밴시가 바퀴를 막아 줍니다.", "Lift the natural CC and hold at a high-ground Bunker with Marauders, a Tank or a Banshee."),
      protoss: x("언덕 위에 충전소를 겹쳐 짓고 버티세요. 바퀴는 공중을 못 때리니 공허 포격기가 가장 확실합니다.", "Stack Batteries up the ramp; Roaches cannot shoot up, so a Void Ray is the surest answer."),
    },
    exposed: x("상대가 벙커나 충전소를 늘렸다면 바퀴 생산을 멈추세요. 앞마당에 일벌레를 채우고 바퀴는 수비에 씁니다.", "If Bunkers or Batteries go up, stop Roaches, saturate the natural and keep them for defense."),
  },
  z_proxy_hatch: {
    late: {
      terran: x("부화장이 완성됐다면 사령부를 띄워 다른 곳에 앉히세요. 점막 밖에서 전차로 천천히 밀어냅니다.", "If it finished, lift your CC elsewhere and clear it from off creep with a Tank."),
      protoss: x("점막 위에서 싸우지 말고 언덕을 지키세요. 불멸자나 공허 포격기로 정리한 뒤 앞마당을 가져갑니다.", "Stay off creep and hold the ramp; clear it with an Immortal or Void Ray, then expand."),
    },
    exposed: x("일꾼이 달라붙으면 부화장을 취소해 자원을 돌려받고, 그 돈으로 내 앞마당을 바로 지으세요.", "If workers attack it, cancel for the refund and put the money into your real natural."),
  },
  z_1base_nydus: {
    late: {
      terran: x("땅굴벌레가 이미 열렸다면 건설로봇을 빼고 병력을 한곳에 모아 입구부터 끊으세요. 조금씩 보내면 집니다.", "If the worm is open, evacuate SCVs and hit it with everything at once, not piecemeal."),
      protoss: x("탐사정을 앞마당으로 옮기고 땅굴벌레를 먼저 때리세요. 충전소 옆에서 싸우면 증원을 버틸 수 있습니다.", "Move Probes away and focus the worm; fight next to Batteries to survive the reinforcements."),
    },
    exposed: x("상대가 본진 시야를 밝혔다면 땅굴을 아끼세요. 여러 곳에 위협만 주면서 앞마당을 지어 따라갑니다.", "If the main is lit up, save the worm; threaten several spots while you expand."),
  },
  z_2base_nydus: {
    late: {
      terran: x("앞마당 병력을 곧바로 본진으로 돌리고 땅굴벌레부터 부수세요. 일꾼은 앞마당으로 피신시킵니다.", "Bring the natural's army straight home, kill the worm first and send SCVs to the natural."),
    },
    exposed: x("번식지는 그대로 살릴 수 있습니다. 땅굴 대신 세 번째 부화장과 맹독충·뮤탈리스크로 전환하세요.", "Your Lair is still useful: switch to a third Hatchery with Banelings or Mutalisks."),
  },
};
