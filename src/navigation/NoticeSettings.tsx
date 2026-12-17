import {Switch,View} from 'react-native';
import {ObjectPage,ProText,Button} from '../components';
import type {NoticeChoice,NoticePreferences} from '../api/proApi';

type Props={data?:NoticePreferences;busy:boolean;message:string;onBack:()=>void;open:(key?:NoticeChoice)=>void};
export function NoticeSettings({data,busy,message,onBack,open}:Props){
  function choice(key:NoticeChoice,label:string){
    if(!data)return null;
    return <View style={{flexDirection:'row',alignItems:'center',gap:12,minHeight:48}}>
      <View style={{flex:1}}><ProText variant="bodyStrong">{label}</ProText></View>
      <Switch accessibilityLabel={label} disabled={busy||!data.inApp} value={data[key]} onValueChange={()=>open(key)}/>
    </View>;
  }
  return <ObjectPage title="Mes notifications" heading="Notifications" object="envelope"
    summary="Ces réglages concernent votre compte Amani." refreshing={busy} onRefresh={()=>open()} onBack={onBack}>
    {!!message&&<ProText accessibilityLiveRegion="polite">{message}</ProText>}
    {!data&&!busy&&<Button label="Actualiser" onPress={()=>open()}/>}
    {data&&<>
      {!data.inApp&&<ProText>Les notifications internes sont désactivées sur ce compte.</ProText>}
      {choice('messages','Nouveaux messages')}
      {choice('appointments','Notifications de rendez-vous')}
      {data.appointments&&<>
        {choice('updates','Créations et changements de rendez-vous')}
        {choice('reminders','Rappels de rendez-vous')}
      </>}
      <ProText>Chaque changement est enregistré séparément. Les notifications sur l’écran verrouillé restent désactivées dans cette version.</ProText>
    </>}
  </ObjectPage>;
}
