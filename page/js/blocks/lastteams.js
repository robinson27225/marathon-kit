// The teams of the last marathon before the kit existed (Connect-a-Thon XVIII, July 2026), as the Marathon Team
// Captains sheet's For the kit tab listed them on 13 December 2026. A marathon with no teams yet starts from the
// marathon before it in this browser, or from this list. Everything here is already public on that marathon's
// registration post. Germany Genies' Signal group link is left out: paste the For the kit tab to bring it back.
export const LAST_MARATHON = "Connect-a-Thon XVIII";

const D = "https://discord.com/channels/494893309152722955/";
const P = "https://www.wikitree.com/photo.php/";
const ALL = "Focus: All profiles";
const T = (group, name, note, space, captains, details, discord, picture = "", contact = "Discord") =>
    ({ group, name, note, space, captains, details, discord: discord ? D + discord : "", contact, contactLink: "", chat: "", picture: picture ? P + picture : "", waiting: true, posted: false });

const TEAMS = [
    T("USA", "Appalachia Roots", "", "Space:Appalachia_Team", "Captain21 (Member-1040), Captain48 (Member-1041), Captain58 (Member-1031)", "USA: [Appalachia](Project:Appalachia)", "1129171652069048320", "8/81/Appalachia_Team-1.png"),
    T("Country", "Banyan Tree", "India", "Space:Banyan_Tree", "Captain41 (Member-1042)", "Focus: India", "1063437351499595906"),
    T("Country", "Canadian Connectors", "", "Space:Canadian_Connectors", "Captain11 (Member-1043)", "Focus: [Canada](Project:Canada)", "834104279643193375", "b/b7/Canadian_Connectors.png"),
    T("USA", "Cornbread Catchers", "Southern", "Space:Cornbread_Catchers", "Captain16 (Member-1044), Captain39 (Member-1045)", "Focus: Southern US\n[Zoom sessions](Space:Team_Marathon_Zoom)", "805469969100832838", "2/29/Cornbread_Catchers-1.png"),
    T("Non-Regional", "Discord Detectives", "", "Space:Discord_Detectives", "Captain04 (Member-1046), Captain25 (Member-1047), Captain53 (Member-1048)", "Focus: All profiles\nCome make friends!", "1354635675269599272", "b/b4/Discord_Dynasty_Destroyers-1.jpg"),
    T("Country", "Eurovines", "Europe", "Space:The_Eurovines", "Captain05 (Member-1049)", "Focus: Europe", "1522335186375803131"),
    T("Country", "Flying Dutchmen", "", "Space:Flying_Dutchmen", "Captain12 (Member-1050), Captain17 (Member-1051)", "Focus: [Netherlands](Project:Netherlands)", "835869997770866728"),
    T("Country", "French Fries", "", "Space:French_Fries", "Captain54 (Member-1052)", "Focus: France", "1153318057809281034", "8/8e/French_Fries.png"),
    T("Country", "Germany Genies", "", "Space:Germany_Genies", "Captain02 (Member-1053)", "Focus: [Germany](Project:Germany)", "856522751173853194", "b/b3/Germany_Genies-1.png", "Signal"),
    T("Non-Regional", "Globetrotters", "", "Space:Globetrotters", "Captain14 (Member-1017)", ALL, "1156962147142742026", "c/c4/Global_Proposal-1.png"),
    T("Non-Regional", "Grave Guardians", "Cemeterists", "Space:Grave_Guardians", "Captain40 (Member-1054), Captain57 (Member-1055)", "Focus: [Cemeterist](Project:Cemeterist)", "1217179174934937730", "e/ef/Grave_Guardians.png"),
    T("Country", "Kiwi Crew", "", "Space:The_Kiwi_Crew", "Captain10 (Member-1056), Captain23 (Member-1057)", "Focus: [New Zealand](Project:New_Zealand)", "856523110056067092", "3/36/The_Kiwi_Crew-4.png"),
    T("Non-Regional", "Legacy Heirs", "", "Space:Legacy_Heirs_Team_Thon_Page", "Captain42 (Member-1058), Captain46 (Member-1059)", ALL, "856524227464396830", "2/28/Legacy_Heirs_Team_Thon_Page-2.jpg"),
    T("USA", "Louisiana Roots", "", "Space:Louisiana_Roots", "Captain65 (Member-1060)", "Focus: [Louisiana](Project:Louisiana)", "1316436452371992647"),
    T("USA", "Mid-Atlantic US", "", "Space:Team_New_York", "Captain45 (Member-1061), Captain51 (Member-1062)", "Focus: [Connecticut](Project:Connecticut), [Delaware](Project:Delaware), [Maryland](Project:Maryland), [New Jersey](Project:New_Jersey), [New York](Project:New_York), [Pennsylvania](Project:Pennsylvania), [Virginia](Project:Virginia), Washington D.C., and [West Virginia](Project:West_Virginia)", "856523726300512296", "d/dc/Team_New_York-8.jpg"),
    T("Country", "Mighty Oaks", "England", "Space:Mighty_Oaks", "Captain27 (Member-1063), Captain29 (Member-1064)", "Focus: [England](Project:England)\n\"Quality over quantity.\"\nEncourages personal goals", "856523180091768873", "d/d4/Mighty_Oaks.jpg"),
    T("USA", "Missouri Cousins", "", "Space:Team_Missouri_-_Source-A-Thon", "Captain44 (Member-1065)", "Focus: [Missouri](Project:Missouri) and surrounding states", "856523798413443072", "6/65/Team_Missouri-2.png"),
    T("Non-Regional", "Musty, Dusty Team", "pre-1500", "Space:Musty_Dusty_Connect-A-Thon_2020", "Captain49 (Member-1066), Captain56 (Member-1067)", "Focus: [Pre-1500 profiles](Help:Pre-1500_Profiles)", "495332324666507265", "3/38/Musty_Dusty_Source-a-Thon_Page.png", "Email"),
    T("Non-Regional", "NEWTs", "new members", "Space:NEWT_Team_Page", "Captain07 (Member-1006)", "Focus: New WikiTree Members\n[Zoom sessions](Space:Team_Marathon_Zoom)", "1217244796863774730", "1/13/NEWT_Team_Page-1.png"),
    T("USA", "Nor'Easters", "", "Space:Nor'easters_Team", "Captain61 (Member-1068)", "Focus: [Massachusetts](Project:Massachusetts), [Maine](Project:Maine), [New Hampshire](Project:New_Hampshire), [Vermont](Project:Vermont), [Rhode Island](Project:Rhode_Island), [Connecticut](Project:Connecticut), Nova Scotia, Newfoundland, New Brunswick, and Prince Edward Island", "856523887089418280", "f/fa/Nor_easters_Team.png"),
    T("Country", "Nordic Navigators", "", "Space:Nordic_Navigators", "Captain28 (Member-1069)", "Focus: [Denmark](Project:Denmark), [Finland](Project:Finland), [Iceland](Project:Iceland), [Sweden](Project:Sweden), and [Norway](Project:Norway)", "924718745027489802", "0/0c/Nordic_Navigators.jpg"),
    T("USA", "Northwest Terriers", "", "Space:Northwest_Terriers_Connect-a-Thon", "Captain35 (Member-1070), Captain60 (Member-1071)", "Focus: [Ohio](Project:Ohio), [Indiana](Project:Indiana), [Illinois](Project:Illinois), [Michigan](Project:Michigan), [Minnesota](Project:Minnesota), and [Wisconsin](Project:Wisconsin)", "856524005657935872", "5/53/Northwest_Terriers_Source-a-Thon-2.jpg"),
    T("Non-Regional", "Notables Network", "", "Space:Notables_Network", "Captain15 (Member-1018)", "Focus: [Notable figures](Project:Notables) and Non-notables too!", "1320798888851935292", "6/60/Notables_Network-3.jpg"),
    T("Country", "Seamróga agus Fòghnain", "Ireland and Scotland", "Space:Seamróga_agus_Fòghnain", "Captain22 (Member-1072), Captain34 (Member-1073), Captain59 (Member-1074), Captain64 (Member-1075)", "Focus: [Ireland](Project:Ireland) and [Scotland](Project:Scotland)", "1145870868183007342"),
    T("Country", "Smoking Snakes", "Brazil", "Space:Cobras_Fumantes", "Captain01 (Member-1076), Captain52 (Member-1077)", "Focus: [Brasil](Space:Project_Brazil)", "1091050343644794981", "9/99/Cobras_Fumantes.png"),
    T("Country", "South African Springboks", "", "Space:Suid_Afrika_Team_Springbokke", "Captain55 (Member-1078), Captain63 (Member-1079)", "Focus: [South Africa](Project:South_Africa)", "856523567008841729", "9/99/Granny_s_pictures-15.png"),
    T("Non-Regional", "Splendid Spruces", "", "Space:The_Splendid_Spruces_Team", "Captain03 (Member-1080)", ALL, "1156962308988346469", "9/9a/The_Splendid_Spruces_Team_Images.jpg"),
    T("Country", "Super Aussie Genies", "", "Space:Super_Aussie_Genies_-_SAG_Challenge_Team", "Captain13 (Member-1081), Captain66 (Member-1082)", "Focus: [Australia](Project:Australia)", "1177650259502043207", "c/c9/Member-1082_-_Collected_Images-1.png"),
    T("Country", "Team Italy", "", "Space:Team_Italy-1", "Captain37 (Member-1026)", "Focus: [Italy](Project:Italy)", "856522809055641600", "a/ac/Team_Italy-1.png"),
    T("Non-Regional", "Team L'Chaim", "", "Space:Team_L’Chaim", "Captain18 (Member-1010)", "Focus: [Jewish](Project:Jewish_Roots) profiles", "1051948452659085333"),
    T("USA", "Team Massachusetts", "", "Space:Team_Massachusetts_-_-Thon_Page", "Captain09 (Member-1083)", "Focus: [Massachusetts](Project:Massachusetts)", "856523671542956052", "c/c0/DBAZ-62.png"),
    T("Non-Regional", "Team Roses", "Black heritage and more", "Space:Team:_A_Rose_by_Any_Other_Name_-_Connect-A-Thon", "Captain19 (Member-1021)", "Focus: [US Black Heritage](Project:US_Black_Heritage)\n[Zoom sessions](Space:Team_Marathon_Zoom)", "496178957264355328", "8/82/Team_A_Rose_By_Any_Other_Name_-_Source-a-Thon-3.png"),
    T("USA", "Team Virginia", "", "Space:Team_Virginia_2026_-_Connect-a-Thon", "Captain08 (Member-1084), Captain43 (Member-1085)", "Focus: [Kentucky](Project:Kentucky), [West Virginia](Project:West_Virginia), and [Virginia](Project:Virginia)\nNon-competitive", "499056867570483210", "7/77/M_Silva_WikiTree_Space-106.png", "Email"),
    T("Non-Regional", "Toddlin' Tortoises", "", "Space:ToddlinTortoisesConnect", "Captain47 (Member-1086), Captain50 (Member-1087), Captain62 (Member-1088)", ALL, "883075486144692314", "a/ad/ToddlinTortoisesConnect-8.png"),
    T("Non-Regional", "Tree Nuts", "", "Space:Tree_Nuts", "Captain32 (Member-1004), Captain38 (Member-1089)", ALL, "806919126064037899", "7/77/Tree_Nuts.png"),
    T("USA", "Western Red Cedars", "", "Space:Western_Red_Cedars", "Azure Robinson (Robinson-27225)", "Focus: [Alaska](Project:Alaska), [Hawaii](Project:Hawaii), [Idaho](Project:Idaho), [Montana](Project:Montana), [Oregon](Project:Oregon), [Washington](Project:Washington_State), and [Wyoming](Project:Wyoming)", "804874046725554216", "4/41/Western_Red_Cedars-16.png"),
    T("Country", "Wizards of Aus", "", "Space:Team_Australia_-_2017_Clean-a-Thon", "Captain36 (Member-1090)", "Focus: [Australia](Project:Australia)", "1177650259502043207", "9/90/WizardsOfAus-7.png"),
];

/** A fresh copy of the list, so editing a marathon's teams never changes it. */
export const lastTeams = () => TEAMS.map((t) => ({ ...t }));

/** A marathon's starting teams, copied from an earlier one: captains still to confirm, nothing posted, no G2G chat. */
export const carryOver = (teams) => teams.map((t) => ({ ...t, waiting: true, posted: false, chat: "" }));
