import type { Race } from "../engine/types";
import { TIPS } from "./tips";
import type { BuildStep, BuildStyle, ScoutBuild, Text } from "./types";

// 정찰 훈련용 빌드 도감 (12일꾼 시작 = 5.0.17 기준).
//
// 타이밍은 Spawning Tool 에 공개된 빌드(source)의 시작 시각을 옮긴 것이다. 임의로 지어낸 수치는 없다.
// 표기: "시각 id", 여러 개는 "*n", 전진 건물은 "@proxy". 예) "0:35 barracks@proxy, 4:21 barracks*2"
// - 일꾼·보급 건물은 생략. 추출장 트릭(곧바로 취소)도 생략.
// - 상황별 팁과 등장 매치업은 tips.ts 에 같은 id 로 적는다.
// - 새 빌드를 추가하면 테스트가 테크트리 순서와 "다른 빌드와 구별 가능한지"를 자동 검사한다.

const SRC = "https://lotv.spawningtool.com/build/";

function sec(mmss: string): number {
  const [m, s] = mmss.split(":").map(Number);
  return m * 60 + s;
}

export function parseSteps(src: string): BuildStep[] {
  return src
    .split(",")
    .map((raw) => {
      const m = raw.trim().match(/^(\d+:\d\d) ([a-z0-9_]+)(?:\*(\d+))?(@proxy)?$/);
      if (!m) throw new Error(`빌드 단계 형식 오류: "${raw.trim()}"`);
      return { t: sec(m[1]), id: m[2], n: Number(m[3] ?? 1), where: m[4] ? "proxy" : "home" } as BuildStep;
    })
    .sort((a, b) => a.t - b.t);
}

function def(
  race: Race,
  id: string,
  style: BuildStyle,
  until: string,
  source: number,
  name: Text,
  desc: Text,
  answer: Text,
  steps: string,
): ScoutBuild {
  return { id, race, style, name, desc, answer, steps: parseSteps(steps), until: sec(until), source: `${SRC}${source}/` };
}

const TERRAN: ScoutBuild[] = [
  def("terran", "t_111", "macro", "4:30", 202941,
    { ko: "사신 더블 1-1-1 (밤까마귀·전차)", en: "Reaper expand 1-1-1 (Raven / Tank)" },
    { ko: "사신 정찰 후 앞마당, 군수공장과 우주공항을 차례로 올리는 가장 표준적인 운영.", en: "The standard opener: Reaper, natural, then Factory and Starport in order." },
    { ko: "정상 운영입니다. 일꾼을 늘리며 세 번째 기지를 준비하세요.", en: "Normal macro. Keep droning/probing and prepare your third base." },
    "0:41 barracks, 0:43 refinery, 1:28 reaper, 1:28 orbital_command, 1:40 command_center, 2:00 marine, 2:08 factory, 2:14 bunker, 2:21 reactor, 2:23 refinery, 2:52 hellion, 2:53 starport, 3:14 tech_lab, 3:23 barracks, 3:36 raven, 4:02 siege_tank, 4:14 barracks, 4:17 stimpack"),
  def("terran", "t_3cc_banshee", "macro", "4:30", 205692,
    { ko: "화염차 밴시 3사령부", en: "Hellion Banshee 3 CC" },
    { ko: "우주공항보다 세 번째 사령부가 먼저 올라가고, 화염차와 은폐 밴시로 시간을 법니다.", en: "Third CC goes down before the Starport; Hellions and cloaked Banshees buy time." },
    { ko: "밴시 대비 탐지기를 미리 확보하고, 늦은 병력 타이밍을 찔러 보세요.", en: "Get detection for Banshees early and punish the thin army." },
    "0:39 barracks, 0:43 refinery, 1:27 reaper, 1:27 orbital_command, 1:38 command_center, 1:58 marine, 2:10 factory, 2:23 reactor, 2:37 command_center, 2:58 starport, 3:06 refinery, 3:09 hellion*2, 3:15 tech_lab, 3:34 hellion*2, 3:41 banshee, 3:56 hellion*2, 3:58 cloaking_field, 4:21 barracks*2"),
  def("terran", "t_211", "pressure", "4:30", 193844,
    { ko: "2-1-1 전투 자극제 의료선", en: "2-1-1 Stim Medivac drop" },
    { ko: "앞마당 직후 두 번째 병영. 전투 자극제와 의료선 2기로 5분 전후에 견제합니다.", en: "Second Barracks right after the natural; Stim plus two Medivacs around 5:00." },
    { ko: "의료선 견제에 대비해 본진과 앞마당에 병력을 나눠 두세요.", en: "Split defenses between main and natural for the drop." },
    "0:41 barracks, 0:45 refinery, 1:29 reaper, 1:30 orbital_command, 1:41 command_center, 1:50 barracks, 2:04 reactor, 2:13 refinery, 2:34 factory, 2:38 tech_lab, 2:43 marine*2, 3:02 stimpack, 3:20 starport, 3:29 reactor, 4:15 medivac*2"),
  def("terran", "t_marine_tank", "pressure", "4:30", 205244,
    { ko: "해병 전차 2기지 타이밍", en: "2-base Marine Tank timing" },
    { ko: "사신 없이 앞마당 후 공학 연구소와 행성 요새. 전차를 꾸준히 모아 6분에 공격합니다.", en: "No Reaper; early Engineering Bay and Planetary Fortress, massing Tanks for a 6:00 attack." },
    { ko: "공성 모드로 자리 잡기 전에 싸우거나, 우회·공중 병력으로 라인을 무너뜨리세요.", en: "Engage before Tanks siege up, or flank / use air to break the line." },
    "0:40 barracks, 0:46 refinery, 1:28 orbital_command, 1:42 command_center, 1:46 reactor, 2:05 factory, 2:20 engineering_bay, 2:22 marine*4, 2:48 tech_lab, 2:53 planetary_fortress, 3:06 siege_tank, 3:38 siege_tank, 3:50 barracks, 4:05 refinery, 4:10 siege_tank, 4:15 starport"),
  def("terran", "t_3reaper", "pressure", "4:30", 185832,
    { ko: "3사신 2화염차", en: "3 Reaper 2 Hellion" },
    { ko: "초반 2가스로 사신을 모으고 화염차와 함께 일꾼을 노립니다. 앞마당은 늦습니다.", en: "Two early gases; Reapers and Hellions hunt workers. The natural is late." },
    { ko: "일꾼 줄을 지킬 병력과 건물 심시티를 갖추면 경제에서 앞섭니다.", en: "Protect your mineral lines and wall; you are ahead economically if you hold." },
    "0:41 barracks, 0:45 refinery, 0:54 refinery, 1:28 orbital_command, 1:28 reaper, 1:42 factory, 2:03 reaper, 2:21 command_center, 2:28 hellion, 2:32 starport, 2:35 reaper, 2:53 hellion, 3:07 refinery, 3:07 reactor, 3:14 tech_lab, 3:35 cyclone, 3:43 marine*2, 3:49 viking*2, 4:08 siege_tank"),
  def("terran", "t_bc", "pressure", "4:30", 159122,
    { ko: "빠른 전투순양함", en: "Fast Battlecruiser" },
    { ko: "초반 2가스, 이른 우주공항과 융합로. 4분대에 전투순양함 생산에 들어갑니다.", en: "Two early gases, fast Starport and Fusion Core; Battlecruiser starts around 4:00." },
    { ko: "대공 유닛과 여왕·추적자·바이킹을 미리 준비하고, 뜨기 전에 압박하세요.", en: "Prepare anti-air (Queens, Stalkers, Vikings) and pressure before it pops." },
    "0:40 barracks, 0:43 refinery, 0:53 refinery, 1:28 orbital_command, 1:28 reaper, 1:44 factory, 2:00 reaper, 2:29 command_center, 2:37 starport, 2:45 hellion, 2:48 reactor, 3:10 tech_lab, 3:14 fusion_core, 3:26 marine*2, 3:29 refinery, 4:04 battlecruiser, 4:29 cyclone"),
  def("terran", "t_3rax", "allin", "2:32", 199534,
    { ko: "무가스 3병영 올인", en: "Gasless 3 Rax all-in" },
    { ko: "가스 없이 1기지에서 병영 셋. 해병과 건설로봇이 함께 옵니다.", en: "No gas, three Barracks on one base; Marines come with SCVs." },
    { ko: "앞마당 욕심을 줄이고 벙커·촉수·충전소로 버티면 이깁니다.", en: "Cut greed and hold with static defense; surviving wins the game." },
    "0:38 barracks, 0:51 barracks, 1:10 barracks, 1:28 marine, 1:34 orbital_command, 1:40 marine, 1:58 marine, 2:32 marine"),
  def("terran", "t_proxy_reaper", "allin", "4:00", 201622,
    { ko: "전진 2병영 사신", en: "Proxy 2 Rax Reaper" },
    { ko: "본진에는 병영이 없고 가스만 있습니다. 내 기지 근처 병영 둘에서 사신이 나옵니다.", en: "Gas but no Barracks at home: two Barracks near your base pump Reapers." },
    { ko: "본진에 병영이 안 보이면 즉시 주변을 수색하고, 일꾼을 뭉쳐 사신을 상대하세요.", en: "No Barracks at home? Search nearby at once and keep workers grouped." },
    "0:35 barracks@proxy, 0:41 refinery, 0:55 barracks@proxy, 1:23 reaper, 1:26 orbital_command, 1:34 refinery, 1:43 reaper, 2:00 reaper, 2:26 factory, 3:13 hellion, 3:40 command_center, 3:54 starport"),
  def("terran", "t_proxy_marauder", "allin", "4:30", 183731,
    { ko: "전진 2병영 불곰", en: "Proxy 2 Rax Marauder" },
    { ko: "전진 병영에 기술실을 달아 충격탄 불곰으로 밀어붙입니다.", en: "Proxied Barracks with Tech Labs push with Concussive Marauders." },
    { ko: "충격탄에 추격당하지 않게 언덕 위에서 수비하고, 앞마당 확장을 미루세요.", en: "Hold on the high ground to avoid the slow, and delay your natural." },
    "0:40 barracks@proxy, 0:44 refinery, 0:56 barracks@proxy, 1:26 tech_lab, 1:27 orbital_command, 1:42 tech_lab, 1:45 marauder, 1:55 concussive_shells, 2:05 marauder, 2:13 marauder, 2:27 marauder, 2:35 marauder, 2:49 bunker@proxy, 3:07 marauder, 4:09 refinery"),
];

const PROTOSS: ScoutBuild[] = [
  def("protoss", "p_robo", "macro", "4:30", 205208,
    { ko: "로봇공학 더블 (불멸자)", en: "Robo expand (Immortal)" },
    { ko: "1관문 앞마당 후 로봇공학 시설. 추적자와 불멸자를 모읍니다.", en: "1-Gate expand into Robotics Facility; Stalkers and Immortals." },
    { ko: "안정적인 운영입니다. 세 번째 기지를 가져가며 불멸자 상성 유닛은 피하세요.", en: "Stable macro. Take your third and avoid armored-heavy armies." },
    "0:40 gateway, 0:48 assimilator, 1:22 nexus, 1:30 cybernetics_core, 1:36 assimilator, 2:06 stalker, 2:36 stalker, 2:45 robotics_facility, 3:00 gateway*2, 3:20 assimilator*2, 3:31 immortal, 3:52 stalker*3, 4:10 immortal, 4:25 stalker*3"),
  def("protoss", "p_oracle", "macro", "3:13", 202053,
    { ko: "우주관문 더블 (예언자)", en: "Stargate expand (Oracle)" },
    { ko: "1관문 앞마당 후 우주관문. 사도로 시야를 잡고 예언자로 일꾼을 견제합니다.", en: "1-Gate expand into Stargate; Adepts scout and the Oracle harasses workers." },
    { ko: "3분대 예언자에 맞춰 일꾼 줄마다 대공(여왕·포탑·추적자)을 두세요.", en: "Have anti-air in every mineral line around 3:45." },
    "0:43 gateway, 0:51 assimilator, 1:27 nexus, 1:36 cybernetics_core, 1:45 assimilator, 2:12 adept, 2:24 stargate, 2:32 adept, 2:38 warpgate, 2:53 adept, 3:13 oracle"),
  def("protoss", "p_blink", "pressure", "4:30", 180543,
    { ko: "3관문 점멸 추적자", en: "3-Gate Blink Stalkers" },
    { ko: "앞마당 후 황혼 의회에서 점멸. 차원 분광기와 추적자로 본진을 파고듭니다.", en: "Twilight Council for Blink after the natural; Stalkers and Prism dive the main." },
    { ko: "본진 언덕 시야를 확보하고, 불곰·불멸자·저글링 포위로 추적자를 잡으세요.", en: "Keep vision of your main's edge; use Marauders, Immortals or surrounds." },
    "0:35 gateway, 0:35 assimilator, 1:24 cybernetics_core, 1:32 nexus, 1:52 assimilator, 1:58 adept, 2:04 warpgate, 2:19 adept, 2:34 twilight_council, 2:44 gateway, 3:02 blink, 3:15 robotics_facility, 3:19 gateway, 3:52 stalker*2, 4:00 warp_prism, 4:15 stalker*3"),
  def("protoss", "p_charge", "macro", "4:30", 197491,
    { ko: "빠른 3연결체 돌진 광전사", en: "Fast third Nexus into Charge" },
    { ko: "황혼 의회에서 돌진을 돌리면서 3분 40초쯤 세 번째 연결체를 가져갑니다.", en: "Charge at the Twilight Council with a third Nexus around 3:40." },
    { ko: "세 번째 연결체 직후 병력이 얇습니다. 찌르거나 같이 확장하세요.", en: "The army is thin right after the third; poke it or expand too." },
    "0:36 gateway, 0:46 assimilator, 1:21 nexus, 1:30 cybernetics_core, 1:38 assimilator, 1:54 stalker, 2:07 warpgate, 2:10 shield_battery, 2:23 sentry, 2:41 twilight_council, 2:49 stalker, 2:59 gateway, 3:14 gateway, 3:18 charge, 3:42 nexus, 3:55 stalker*2, 4:16 robotics_facility, 4:21 zealot, 4:24 assimilator"),
  def("protoss", "p_glaive", "allin", "4:12", 158255,
    { ko: "5관문 공명 파열포 사도", en: "5-Gate Glaive Adepts" },
    { ko: "황혼 의회가 점멸보다 빠르고 3분 30초쯤 관문이 5개까지 늘어납니다.", en: "Early Twilight Council, then Gateways jump to five around 3:30." },
    { ko: "사도는 중장갑에 약합니다. 바퀴·불곰·추적자로 맞서고 일꾼 대피를 준비하세요.", en: "Adepts are weak to armored units: Roaches, Marauders, Stalkers." },
    "0:47 gateway, 0:54 assimilator, 1:26 nexus, 1:34 cybernetics_core, 1:43 assimilator, 2:10 adept, 2:23 twilight_council, 2:25 warpgate, 2:32 stalker, 2:52 robotics_facility, 3:17 resonating_glaives, 3:18 gateway*2, 3:32 gateway*2, 3:40 warp_prism, 3:58 assimilator*2, 4:12 adept*3"),
  def("protoss", "p_dt", "allin", "3:49", 187995,
    { ko: "1기지 암흑 기사", en: "1-base Dark Templar" },
    { ko: "앞마당 없이 2가스, 황혼 의회와 암흑 성소. 3분 50초쯤 암흑 기사가 옵니다.", en: "No natural, two gases, Twilight into Dark Shrine; DTs around 3:50." },
    { ko: "즉시 탐지기를 준비하세요: 미사일 포탑, 포자 촉수, 광자포·관측선.", en: "Get detection now: Turrets, Spores, Cannons or an Observer." },
    "0:36 gateway, 0:46 assimilator, 0:55 assimilator, 1:23 cybernetics_core, 1:59 twilight_council, 2:00 warpgate, 2:02 stalker, 2:12 robotics_facility, 2:37 dark_shrine, 2:44 gateway*2, 2:59 warp_prism, 3:07 gateway, 3:49 dark_templar*3"),
  def("protoss", "p_4gate", "allin", "4:30", 162591,
    { ko: "1기지 4관문", en: "1-base 4-Gate" },
    { ko: "앞마당 없이 관문만 넷. 차원 관문 완성과 함께 추적자가 몰려옵니다.", en: "No natural, just four Gateways; Stalkers flood in once Warp Gate finishes." },
    { ko: "수정탑을 찾아 끊고, 첫 두 번의 소환만 막으면 경제로 이깁니다.", en: "Kill the forward Pylon; hold the first two warp-ins and you win on economy." },
    "0:46 gateway, 0:53 assimilator, 1:11 gateway, 1:33 cybernetics_core, 1:37 assimilator, 1:51 gateway, 2:05 warpgate, 2:11 stalker*2, 2:21 gateway, 2:38 stalker*2, 2:49 sentry, 3:08 stalker*3, 4:05 stalker*4"),
  def("protoss", "p_cannon", "allin", "3:25", 111383,
    { ko: "광자포 러시", en: "Cannon rush" },
    { ko: "관문 대신 제련소가 먼저. 내 기지 근처에 수정탑과 광자포가 올라옵니다.", en: "Forge before Gateway; Pylons and Cannons appear at your base." },
    { ko: "첫 수정탑과 건설 중인 광자포를 일꾼으로 바로 끊으세요.", en: "Pull workers immediately to kill the first Pylons and warping Cannons." },
    "0:31 forge, 1:25 photon_cannon*2@proxy, 2:04 photon_cannon@proxy, 2:14 photon_cannon*3@proxy, 3:08 photon_cannon*3@proxy, 3:23 gateway, 3:25 assimilator*2"),
  def("protoss", "p_proxy_void", "allin", "3:19", 132633,
    { ko: "전진 우주관문 공허 포격기", en: "Proxy Stargate Void Ray" },
    { ko: "본진은 1관문 2가스뿐. 숨긴 우주관문에서 공허 포격기와 충전소로 압박합니다.", en: "One Gateway and two gases at home; a hidden Stargate makes Void Rays with Batteries." },
    { ko: "2가스인데 테크 건물이 안 보이면 의심하고, 대공 유닛을 모아 충전소 밖에서 싸우세요.", en: "Two gases with no visible tech is the tell. Mass anti-air and fight away from Batteries." },
    "0:26 gateway, 0:41 assimilator, 0:53 assimilator, 1:15 cybernetics_core, 1:54 stargate@proxy, 1:56 adept, 2:01 warpgate, 2:19 stalker, 2:29 void_ray, 2:45 shield_battery@proxy, 2:58 void_ray, 3:07 shield_battery@proxy"),
  def("protoss", "p_proxy_robo", "allin", "2:53", 202047,
    { ko: "2관문 전진 로봇공학", en: "2-Gate proxy Robo" },
    { ko: "1기지 2관문 추적자를 모으고, 숨긴 로봇공학 시설에서 불멸자를 뽑습니다.", en: "2-Gate Stalkers on one base with Immortals from a hidden Robotics Facility." },
    { ko: "3분 전후 교전입니다. 충전소를 짓고 수정탑과 로봇공학 시설을 찾아내세요.", en: "The fight comes around 3:00+. Build Batteries and hunt the proxy." },
    "0:37 gateway, 0:46 assimilator, 0:56 assimilator, 1:08 gateway, 1:24 cybernetics_core, 2:01 robotics_facility@proxy, 2:01 warpgate, 2:04 stalker, 2:13 stalker, 2:33 stalker, 2:38 stalker, 2:53 immortal"),
  def("protoss", "p_2gate_stargate", "macro", "2:55", 202046,
    { ko: "2관문 우주관문 후 앞마당", en: "2-Gate Stargate into expand" },
    { ko: "2관문 사도로 안전을 챙기고 우주관문을 올린 뒤 3분쯤 앞마당을 가져갑니다.", en: "2-Gate Adepts for safety, Stargate, then a natural around 3:00." },
    { ko: "사도 견제를 막고, 앞마당이 늦은 만큼 경제에서 앞서 나가세요.", en: "Hold the Adepts and use their late natural to get ahead." },
    "0:37 gateway, 0:46 assimilator, 1:05 assimilator, 1:13 gateway, 1:24 cybernetics_core, 2:00 adept*2, 2:20 stargate, 2:32 stalker, 2:40 stalker, 2:55 nexus"),
];

const ZERG: ScoutBuild[] = [
  def("zerg", "z_3hatch", "macro", "4:30", 199494,
    { ko: "표준 3부화장 운영", en: "Standard 3-Hatch macro" },
    { ko: "선앞마당 후 가스, 산란못. 2분 40초쯤 세 번째 부화장을 폅니다.", en: "Hatch, gas, pool, then a third Hatchery around 2:40." },
    { ko: "정상 운영입니다. 견제로 일벌레 늘리는 속도를 늦추고 같이 확장하세요.", en: "Normal macro. Harass to slow droning and expand alongside." },
    "0:45 hatchery, 1:06 extractor, 1:10 spawning_pool, 1:57 queen*2, 1:59 zergling*2, 2:12 metabolic_boost, 2:33 queen, 2:43 hatchery, 3:20 queen, 3:27 spore_crawler, 3:39 zergling*10, 3:40 roach_warren"),
  def("zerg", "z_bane_bust", "allin", "4:21", 78463,
    { ko: "3부화장 맹독충 돌파", en: "3-Hatch Baneling bust" },
    { ko: "겉보기는 3부화장 운영인데 3분쯤 맹독충 둥지가 올라가고 저글링이 쏟아집니다.", en: "Looks like macro, but a Baneling Nest at 3:00 and a flood of Zerglings follow." },
    { ko: "입구를 건물로만 막지 말고 화염차·공성 전차·광자포로 뒤를 받치세요.", en: "Do not rely on a wall alone; back it with Hellions, Tanks or Cannons." },
    "0:52 hatchery, 1:09 extractor, 1:15 spawning_pool, 2:02 zergling*4, 2:03 queen*2, 2:15 metabolic_boost, 2:40 hatchery, 2:58 zergling*2, 3:03 baneling_nest, 3:06 zergling*4, 3:12 zergling*10, 3:46 baneling*2, 4:21 baneling*4"),
  def("zerg", "z_2base_muta", "pressure", "4:30", 199493,
    { ko: "2부화장 뮤탈리스크", en: "2-Hatch Mutalisk" },
    { ko: "세 번째 부화장 없이 번식지를 서두르고, 3분 30초쯤 둥지탑을 올립니다.", en: "No third Hatchery; fast Lair and a Spire around 3:30." },
    { ko: "5분 전에 포탑·충전소·포자를 준비하고, 둥지탑 완성 전에 압박하세요.", en: "Have static anti-air before 5:00 and pressure before the Spire is done." },
    "0:35 hatchery, 0:40 extractor, 1:01 spawning_pool, 1:25 extractor, 1:48 queen*2, 2:23 queen, 2:33 lair, 3:14 evolution_chamber, 3:19 extractor*3, 3:24 roach_warren, 3:32 spire, 4:05 roach*3, 4:18 roach*3"),
  def("zerg", "z_2base_ravager", "allin", "4:30", 185717,
    { ko: "2부화장 바퀴 궤멸충", en: "2-Hatch Roach Ravager" },
    { ko: "2부화장에서 2분 40초쯤 바퀴 소굴. 바퀴와 궤멸충에 저글링을 섞어 밀어붙입니다.", en: "Roach Warren around 2:40 on two bases; Roach, Ravager and Zergling push." },
    { ko: "담즙을 피하며 싸우고, 불멸자·공성 전차·공중 유닛으로 맞서세요.", en: "Dodge biles; Immortals, Tanks and air units answer it." },
    "0:33 hatchery, 0:59 spawning_pool, 1:39 extractor, 1:46 queen*2, 2:43 roach_warren, 2:47 metabolic_boost, 2:51 extractor, 3:15 extractor, 3:23 roach*6, 3:32 zergling*8, 3:45 ravager, 3:55 ravager, 4:01 zergling*8, 4:07 lair"),
  def("zerg", "z_12pool", "allin", "2:33", 98575,
    { ko: "12못 저글링", en: "12 Pool" },
    { ko: "일벌레를 늘리지 않고 바로 산란못. 1분 20초쯤 저글링이 출발합니다.", en: "Pool with no extra drones; Zerglings leave around 1:20." },
    { ko: "입구를 막고 일꾼까지 동원해 첫 저글링을 막으면 유리합니다.", en: "Wall and pull workers; holding the first Zerglings puts you ahead." },
    "0:18 spawning_pool, 1:08 zergling*6, 1:15 zergling*2, 1:22 hatchery, 1:31 zergling*2, 1:39 zergling*2, 1:45 queen, 2:19 queen, 2:33 queen"),
  def("zerg", "z_1base_bane", "allin", "3:00", 150430,
    { ko: "1부화장 맹독충 올인", en: "1-Hatch Baneling all-in" },
    { ko: "앞마당 없이 선가스 후 빠른 산란못. 1분 40초쯤 맹독충 둥지가 올라갑니다.", en: "No natural; gas then a very fast pool, Baneling Nest around 1:40." },
    { ko: "뭉쳐 있지 말고 입구 건물을 두 겹으로. 맹독충을 원거리에서 끊으세요.", en: "Do not clump; double your wall and snipe Banelings at range." },
    "0:16 extractor, 0:25 spawning_pool, 1:14 queen, 1:15 zergling, 1:20 metabolic_boost, 1:30 zergling, 1:42 baneling_nest, 2:30 baneling*6, 3:00 baneling*2"),
  def("zerg", "z_pool_roach", "allin", "3:28", 195147,
    { ko: "선못 바퀴 궤멸충 (16못)", en: "Pool-first Roach Ravager" },
    { ko: "산란못이 앞마당보다 먼저. 2분 전에 바퀴 소굴이 올라가 3분대에 몰아칩니다.", en: "Pool before Hatch; Roach Warren before 2:00 and an attack in the 3:00s." },
    { ko: "산란못이 빠르고 앞마당이 늦으면 바로 수비 건물을 늘리세요.", en: "Fast pool with a delayed Hatchery means add defenses right away." },
    "0:39 spawning_pool, 1:01 extractor, 1:11 hatchery, 1:26 queen, 1:27 zergling*4, 1:54 roach_warren, 2:05 metabolic_boost, 2:35 roach*3, 2:47 zergling*6, 3:13 ravager"),
  def("zerg", "z_proxy_hatch", "allin", "2:28", 139512,
    { ko: "전진 부화장 바퀴", en: "Proxy Hatch Roach" },
    { ko: "앞마당 자리가 비어 있고 부화장은 내 기지 앞에. 2가스 바퀴로 이어집니다.", en: "Their natural is empty: the Hatchery is at your door, followed by 2-gas Roaches." },
    { ko: "부화장이 완성되기 전에 일꾼과 첫 병력으로 취소시키세요.", en: "Force a cancel with workers and first units before it finishes." },
    "0:36 hatchery@proxy, 0:50 spawning_pool, 1:06 extractor, 1:16 extractor, 1:40 roach_warren, 2:20 roach*3"),
  def("zerg", "z_1base_nydus", "allin", "3:50", 113067,
    { ko: "1부화장 땅굴망", en: "1-Hatch Nydus" },
    { ko: "앞마당 없이 2가스와 2분 번식지. 3분쯤 땅굴망으로 본진을 급습합니다.", en: "No natural, two gases, Lair at 2:00, Nydus Network around 3:00." },
    { ko: "본진 구석 시야를 밝히고, 땅굴벌레가 나오는 즉시 끊으세요.", en: "Light up the corners of your main and kill the worm as it emerges." },
    "0:12 extractor, 0:33 spawning_pool, 0:43 extractor, 1:20 zergling*2, 1:21 queen, 1:27 metabolic_boost, 1:43 zergling*4, 1:59 lair, 2:31 zergling*8, 2:57 queen, 3:02 nydus_network"),
  def("zerg", "z_2base_nydus", "allin", "4:26", 175355,
    { ko: "2부화장 빠른 땅굴망", en: "2-Hatch fast Nydus" },
    { ko: "선가스 앞마당. 2분대 초반에 번식지를 가고 3분 20초쯤 땅굴망이 올라갑니다.", en: "Gas before Hatch; Lair just after 2:00, Nydus Network around 3:20." },
    { ko: "2부화장인데 번식지가 빠르면 의심하고, 본진에 시야와 병력을 남기세요.", en: "Fast Lair on two bases is the tell; keep vision and units at home." },
    "0:38 extractor, 1:00 hatchery, 1:20 spawning_pool, 2:07 lair, 2:12 queen, 2:14 zergling*4, 2:23 metabolic_boost, 2:37 zergling*8, 2:50 queen, 3:09 queen, 3:18 nydus_network, 3:20 zergling*4, 3:36 zergling*4"),
];

export const SCOUT_BUILDS: ScoutBuild[] = [...TERRAN, ...PROTOSS, ...ZERG];

/** 상대 종족의 빌드. 내 종족(me)을 주면 그 매치업에서 만날 수 있는 것만. */
export function buildsOf(race: Race, me: Race | "all" = "all"): ScoutBuild[] {
  return SCOUT_BUILDS.filter((b) => b.race === race && (me === "all" || me in TIPS[b.id].late));
}
