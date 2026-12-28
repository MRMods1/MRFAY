import React, { useMemo, useState } from "react";
import { SafeAreaView, View, Text, TextInput, ScrollView, TouchableOpacity, StatusBar, StyleSheet } from "react-native";

const tracks = [
  {id:"1",title:"Midnight Drive",artist:"MRFAY Sessions",duration:"3:42",tag:"Chill"},
  {id:"2",title:"Purple Sky",artist:"Nova Lane",duration:"4:08",tag:"Pop"},
  {id:"3",title:"Neon Heart",artist:"The Echoes",duration:"3:16",tag:"Electronic"},
  {id:"4",title:"Quiet Waves",artist:"Luna North",duration:"2:58",tag:"Ambient"}
];
const words = {
  en:{home:"Home",search:"Search",library:"Your Library",greeting:"Good evening",made:"Made for you",popular:"Popular tracks",playlists:"Your playlists",hint:"Songs, artists, albums...",now:"NOW PLAYING",empty:"No matches found",liked:"Liked Songs",recent:"Recently played",play:"Play",language:"العربية",subtitle:"YOUR MUSIC. YOUR WORLD.",all:"See all"},
  ar:{home:"الرئيسية",search:"بحث",library:"مكتبتك",greeting:"مساء الخير",made:"اختيارات لك",popular:"أغانٍ شائعة",playlists:"قوائمك",hint:"أغانٍ، فنانون، ألبومات...",now:"يُشغّل الآن",empty:"لا توجد نتائج",liked:"الأغاني المفضلة",recent:"استمعت إليها مؤخرًا",play:"تشغيل",language:"English",subtitle:"موسيقاك. عالمك.",all:"عرض الكل"}
};

export default function App(){
 const [lang,setLang]=useState("ar"),[tab,setTab]=useState("home"),[query,setQuery]=useState("");
 const [current,setCurrent]=useState(tracks[0]),[playing,setPlaying]=useState(false),[liked,setLiked]=useState(["2"]);
 const t=words[lang],rtl=lang==="ar";
 const results=useMemo(()=>tracks.filter(x=>(x.title+" "+x.artist+" "+x.tag).toLowerCase().includes(query.toLowerCase())),[query]);
 const choose=x=>{setCurrent(x);setPlaying(true)};
 const toggleLike=id=>setLiked(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
 const Track=({item})=><TouchableOpacity style={[s.track,rtl&&s.reverse]} onPress={()=>choose(item)}>
  <View style={s.cover}><Text style={s.note}>♫</Text></View>
  <View style={[s.info,rtl&&s.right]}><Text style={s.trackTitle}>{item.title}</Text><Text style={s.artist}>{item.artist} · {item.tag}</Text></View>
  <TouchableOpacity onPress={()=>toggleLike(item.id)}><Text style={[s.heart,{color:liked.includes(item.id)?"#C45BFF":"#777"}]}>{liked.includes(item.id)?"♥":"♡"}</Text></TouchableOpacity>
  <Text style={s.duration}>{item.duration}</Text>
 </TouchableOpacity>;
 return <SafeAreaView style={s.safe}><StatusBar barStyle="light-content"/>
  <View style={[s.header,rtl&&s.reverse]}><View style={rtl&&s.right}><Text style={s.brand}>MRFAY</Text><Text style={s.tagline}>{t.subtitle}</Text></View>
   <TouchableOpacity style={s.lang} onPress={()=>setLang(lang==="ar"?"en":"ar")}><Text style={s.langText}>{t.language}</Text></TouchableOpacity></View>
  <ScrollView contentContainerStyle={s.content}>
   {tab==="home"&&<><Text style={[s.greeting,rtl&&s.textRight]}>{t.greeting} 👋</Text><Text style={[s.heading,rtl&&s.textRight]}>{t.made}</Text>
    <View style={s.hero}><Text style={s.eyebrow}>MRFAY • MIX 01</Text><Text style={s.heroTitle}>Purple{"\n"}Nights</Text><Text style={s.heroSub}>A little more music, a little less noise.</Text><TouchableOpacity style={s.heroBtn} onPress={()=>choose(tracks[1])}><Text style={s.heroBtnText}>▶  {t.play}</Text></TouchableOpacity></View>
    <View style={[s.section,rtl&&s.reverse]}><Text style={s.heading}>{t.popular}</Text><Text style={s.all}>{t.all}</Text></View>{tracks.map(x=><Track key={x.id} item={x}/>)}
    <Text style={[s.heading,rtl&&s.textRight]}>{t.playlists}</Text><View style={[s.playlist,rtl&&s.reverse]}><View style={s.playlistArt}><Text style={s.note}>♥</Text></View><View style={rtl&&s.right}><Text style={s.trackTitle}>{t.liked}</Text><Text style={s.artist}>{liked.length} tracks</Text></View></View></>}
   {tab==="search"&&<><Text style={[s.heading,rtl&&s.textRight]}>{t.search}</Text><TextInput value={query} onChangeText={setQuery} placeholder={t.hint} placeholderTextColor="#777" style={[s.search,rtl&&s.textRight]}/>{results.length?results.map(x=><Track key={x.id} item={x}/>):<Text style={s.empty}>{t.empty}</Text>}</>}
   {tab==="library"&&<><Text style={[s.heading,rtl&&s.textRight]}>{t.library}</Text><View style={[s.playlist,rtl&&s.reverse]}><View style={s.playlistArt}><Text style={s.note}>♥</Text></View><View style={rtl&&s.right}><Text style={s.trackTitle}>{t.liked}</Text><Text style={s.artist}>{liked.length} tracks</Text></View></View>{tracks.filter(x=>liked.includes(x.id)).map(x=><Track key={x.id} item={x}/>)}<Text style={[s.heading,rtl&&s.textRight]}>{t.recent}</Text><Track item={current}/></>}
  </ScrollView>
  <View style={[s.player,rtl&&s.reverse]}><View style={s.mini}><Text style={s.note}>♫</Text></View><View style={[s.playerInfo,rtl&&s.right]}><Text numberOfLines={1} style={s.playerTitle}>{current.title}</Text><Text style={s.artist}>{current.artist}</Text></View><TouchableOpacity onPress={()=>toggleLike(current.id)}><Text style={s.heart}>{liked.includes(current.id)?"♥":"♡"}</Text></TouchableOpacity><TouchableOpacity style={s.playCircle} onPress={()=>setPlaying(!playing)}><Text style={s.playGlyph}>{playing?"Ⅱ":"▶"}</Text></TouchableOpacity></View>
  <View style={[s.tabs,rtl&&s.reverse]}>{[["home","⌂",t.home],["search","⌕",t.search],["library","▤",t.library]].map(([id,ic,label])=><TouchableOpacity key={id} style={s.tab} onPress={()=>setTab(id)}><Text style={[s.tabIcon,tab===id&&s.active]}>{ic}</Text><Text style={[s.tabLabel,tab===id&&s.active]}>{label}</Text></TouchableOpacity>)}</View>
 </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:"#08080B"},content:{paddingHorizontal:20,paddingTop:12,paddingBottom:22},
 header:{paddingHorizontal:20,paddingTop:12,paddingBottom:14,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},reverse:{flexDirection:"row-reverse"},
 right:{alignItems:"flex-end"},textRight:{textAlign:"right"},brand:{color:"#fff",fontSize:26,fontWeight:"900",letterSpacing:3},tagline:{color:"#A85BDE",fontSize:9,letterSpacing:1.3,marginTop:2},
 lang:{borderWidth:1,borderColor:"#39313F",borderRadius:20,paddingHorizontal:13,paddingVertical:8},langText:{color:"#D8B7F0",fontSize:12,fontWeight:"700"},
 greeting:{color:"#aaa",fontSize:14,marginTop:8,marginBottom:12},heading:{color:"#fff",fontSize:20,fontWeight:"800",marginTop:18,marginBottom:13},
 hero:{height:190,borderRadius:22,backgroundColor:"#21102D",padding:20,justifyContent:"center",overflow:"hidden"},eyebrow:{color:"#D9A9F4",fontSize:10,letterSpacing:2,fontWeight:"700"},heroTitle:{color:"#fff",fontSize:31,fontWeight:"900",marginTop:8,lineHeight:34},heroSub:{color:"#C9B7D2",fontSize:10,marginTop:5},heroBtn:{backgroundColor:"#B84CF0",alignSelf:"flex-start",paddingHorizontal:17,paddingVertical:9,borderRadius:22,marginTop:12},heroBtnText:{color:"#100817",fontWeight:"900",fontSize:12},
 section:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},all:{color:"#B96BE7",fontSize:12,marginTop:12},
 track:{flexDirection:"row",alignItems:"center",paddingVertical:9,borderBottomWidth:1,borderBottomColor:"#17171D"},cover:{width:48,height:48,borderRadius:10,backgroundColor:"#251631",alignItems:"center",justifyContent:"center"},note:{color:"#D17BFF",fontSize:25},info:{flex:1,marginHorizontal:12},trackTitle:{color:"#F5F1F7",fontSize:14,fontWeight:"700"},artist:{color:"#88818F",fontSize:11,marginTop:4},heart:{color:"#C45BFF",fontSize:20,paddingHorizontal:8},duration:{color:"#777",fontSize:10,marginLeft:7},
 playlist:{flexDirection:"row",alignItems:"center",paddingVertical:10},playlistArt:{width:54,height:54,borderRadius:12,backgroundColor:"#422052",alignItems:"center",justifyContent:"center",marginRight:13},
 search:{backgroundColor:"#19171D",borderRadius:13,paddingHorizontal:15,paddingVertical:13,color:"#fff",marginBottom:15},empty:{color:"#888",textAlign:"center",marginTop:35},
 player:{flexDirection:"row",alignItems:"center",backgroundColor:"#17131B",marginHorizontal:10,borderRadius:14,padding:9,borderWidth:1,borderColor:"#33243D"},mini:{width:38,height:38,borderRadius:8,backgroundColor:"#382044",alignItems:"center",justifyContent:"center"},playerInfo:{flex:1,marginHorizontal:10},playerTitle:{color:"#fff",fontSize:12,fontWeight:"700"},playCircle:{width:34,height:34,borderRadius:17,backgroundColor:"#C05AF1",alignItems:"center",justifyContent:"center"},playGlyph:{color:"#16091E",fontSize:15,fontWeight:"900"},
 tabs:{flexDirection:"row",justifyContent:"space-around",paddingTop:10,paddingBottom:8},tab:{alignItems:"center",minWidth:75},tabIcon:{color:"#777",fontSize:22},tabLabel:{color:"#777",fontSize:10,marginTop:2},active:{color:"#C66AF3"}
});
