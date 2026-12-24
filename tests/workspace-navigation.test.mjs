import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const source=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{
  module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX
}});
import {openingAllowed} from '../src/navigation/openingGate.ts';
const tick=()=>new Promise(resolve=>setImmediate(resolve));

// Exercise the real route callbacks with in-memory hooks and no native or network access.
function app(overrides={},alertsEnabled=false,payoutTestEnabled=false,life){
  let cursor=0;
  const opening={load:async()=>{},finish:()=>{},subscribe:()=>()=>{},snapshot:()=>overrides.opening??'done'};
  const state={step:overrides.step??'verified',approved:true,application:{documents:[]},identity:{role:'PROFESSIONAL',userId:2,profileId:8}};
  const memory=[],out={},effects=[];
  if(life){life.state=state;state.presentation=life.presentation;state.pricing=life.pricing;if(life.role)state.identity.role=life.role;}
  const session={watchShared:()=>{},watchNotices:()=>{},watchIncoming:()=>{},openDay:async()=>{},snapshot:()=>state,openEarnings:page=>{state.earnings={page};},
    openDisputes:page=>{state.disputes={page};},fileClaim:input=>{state.claimReceipt='DIS-1';state.claimOperation=input.operation;},...overrides};
  for(const method of ['openEarnings','openWithdrawals','submitWithdrawal','openGroups','openGroupThread'])if(session[method])session[method]=session[method].bind(session);
  if(session.openAlerts)session.openAlerts=session.openAlerts.bind(session);
  const jsx=(type,props)=>({type,props});
  const deps=new Proxy({selectReport:overrides.selectReport,toReportError:v=>v,monthOf:()=> '2025-01',toFinanceError:v=>v,toClaimError:v=>v,toNoticeError:v=>v,toPricingError:v=>v,toProfileError:v=>v,toAuthError:v=>v,toGroupError:v=>v,payoutTestEnabled,alertsEnabled,session,opening,openingAllowed,jsx,jsxs:jsx,createElement:jsx,StyleSheet:{create:s=>s},
    CallCover:{Provider:'Provider'},File:life?.File,describeAttachment:file=>file,BackHandler:{addEventListener:()=>({})},
    AppState:{currentState:'active',addEventListener:()=>({})},useFonts:()=>[true],
    useSyncExternalStore:(_,snapshot)=>snapshot===opening.snapshot?snapshot():state,useEffect:fn=>{if(life)effects.push(fn)},useRef:v=>memory[cursor++]??={current:v},
    useState:v=>{
      const i=cursor++;
      if(!(i in memory))memory[i]=v;
      return [memory[i],next=>memory[i]=typeof next==='function'?next(memory[i]):next];
    }},{get:(obj,key)=>obj[key]??key});
  new Function('require','exports',outputText)(()=>deps,out);
  function find(node,name){
    if(!node)return;
    if(Array.isArray(node))return node.map(child=>find(child,name)).find(Boolean);
    if(node.type===name||node.props?.title===name)return node.props;
    return find(node.props?.children,name);
  }
  return (name,required=true)=>{
    cursor=0;
    const props=find(out.default(),name);
    for(const effect of effects.splice(0))effect();
    if(required)assert.ok(props,name);
    return props;
  };
}
test('income, claim form, list and back preserve pagination and keep payouts disabled',async()=>{
  const screen=app();
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('earnings');await tick();
  assert.equal(screen('EarningsScreen').onWithdraw,undefined);
  screen('EarningsScreen').onOpenPage(2);await tick();
  const row={id:12,currency:'XOF',purpose:'Test',gross:'5000'};
  screen('EarningsScreen').onClaim(row);
  assert.equal(screen('NewClaimScreen').operation.id,12);
  screen('NewClaimScreen').onBack();
  assert.equal(screen('EarningsScreen').earnings.page,2);
  screen('EarningsScreen').onOpenClaims();await tick();
  screen('ClaimsScreen').onOpenPage(3);await tick();
  assert.equal(screen('ClaimsScreen').claims.page,3);
  screen('ClaimsScreen').onBack();
  assert.equal(screen('Workspace').current,'space');
  screen('SpaceScreen').onOpen('earnings');await tick();
  screen('EarningsScreen').onClaim(row);
  screen('NewClaimScreen').onSubmit({operation:12});await tick();
  assert.equal(screen('NewClaimScreen').receipt,'DIS-1');
  screen('NewClaimScreen').onBack();
  screen('EarningsScreen').onClaim({...row,id:13});
  assert.equal(screen('NewClaimScreen').receipt,undefined);
  screen('NewClaimScreen').onOpenClaims();await tick();
  screen('ClaimsScreen').onBack();
  assert.equal(screen('Workspace').current,'space');
});

test('the alert entry stays hidden by default and reading a detail never accepts it',async()=>{
  const hidden=app();
  hidden('Workspace').onSelect('space');
  assert.ok(!hidden('SpaceScreen').pages.includes('alerts'));
  const calls=[];
  const screen=app({
    openAlerts(){this.snapshot().alerts={checkedAt:50,items:[{id:7,time:22,escalated:false}]};},
    acknowledgeAlert(id){
      calls.push(id);
      this.snapshot().alerts={items:[],receipt:{id,result:'unknown'}};
    },
  },true);
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('alerts');await tick();
  assert.equal(screen('AlertsScreen').checkedAt,50);
  screen('AlertsScreen').onOpen(7);
  assert.deepEqual(calls,[]);
  screen('AlertScreen').onAccept();await tick();
  assert.equal(screen('AlertScreen').alert.id,7);
  assert.equal(screen('AlertScreen').onWrite,undefined);
  screen('AlertScreen').onCheck();await tick();
  assert.deepEqual(calls,[7]);
});

test('test payouts require review and an uncertain request opens the history without repeating the post',async()=>{
  let sent=0;
  const screen=app({
    openEarnings(){this.snapshot().earnings={wallet:{currency:'XOF',available:'2500'}};},
    submitWithdrawal(){sent++;this.snapshot().payout='unknown';},
    openWithdrawals(page){this.snapshot().withdrawals={rows:[],page};},
  },false,true);
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('earnings');await tick();
  screen('EarningsScreen').onWithdraw();
  assert.equal(screen('WithdrawScreen').available,'2500');
  assert.equal(sent,0);
  screen('WithdrawScreen').onSubmit({amount:'100',network:'MTN',number:'0100000012'});await tick();
  assert.equal(screen('WithdrawScreen').result,'unknown');
  screen('WithdrawScreen').onOpenHistory();await tick();
  assert.equal(screen('WithdrawalsScreen').unconfirmed,true);
  assert.equal(sent,1);
});

test('group routes preserve uncertain drafts, reload without sending, and clear after confirmed delivery',async()=>{
  const row={id:3,channel:'channel',live:true,archived:false,members:[4]};
  const sent=[];
  const screen=app({
    openGroups(){this.snapshot().groups={rows:[row],contacts:[]};},
    openGroupThread(id,text){
      const state=this.snapshot();
      if(text){
        sent.push(text);
        if(sent.length===1){state.groups=undefined;throw Error('group-message-check');}
      }
      state.groups.thread={id,messages:[]};
    },
  });
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('groups');await tick();
  screen('GroupsScreen').onCreate();
  screen('NewGroupScreen').onBack();await tick();
  screen('GroupsScreen').onOpen(3);
  screen('GroupScreen').onOpenThread();await tick();
  screen('GroupConversationScreen').onChangeDraft('Test');
  screen('GroupConversationScreen').onSend('Test');await tick();
  assert.equal(screen('GroupConversationScreen').error,'group-message-check');
  assert.equal(screen('GroupConversationScreen').draft,'Test');
  screen('GroupConversationScreen').onReload();await tick();
  assert.deepEqual(sent,['Test']);
  screen('GroupConversationScreen').onSend('Test');await tick();
  assert.equal(screen('GroupConversationScreen').draft,'');
  screen('GroupConversationScreen').onBack();await tick();
  screen('GroupScreen').onBack();await tick();
  screen('GroupsScreen').onBack();
  assert.equal(screen('Workspace').current,'space');
});
test('space loads resources and notices separately and rejects disabled routes',async()=>{
  const calls=[];
  const screen=app({openLibrary:async()=>{calls.push('library')},openNotices:async()=>{calls.push('notices')}});
  screen('Workspace').onSelect('space');
  const menu=screen('SpaceScreen');
  for(const page of ['withdrawals','alerts','profile']){
    assert.ok(!menu.pages.includes(page));
    menu.onOpen(page);
  }
  menu.onOpen('resources');await tick();
  assert.ok(screen('ResourcePanel'));
  assert.equal(screen('NoticesScreen',false),undefined);
  screen('ResourcePanel').back();
  screen('SpaceScreen').onOpen('notices');await tick();
  assert.ok(screen('NoticesScreen'));
  assert.equal(screen('ResourcePanel',false),undefined);
  assert.deepEqual(calls,['library','notices']);
});
test('system picker restores the form only to the same approved owner after unlock',async()=>{
  for(const outcome of ['same','different','revoked','cancel']){
    let finish,loads=0;
    const life={File:{pickFileAsync:()=>new Promise(resolve=>finish=resolve)}};
    const screen=app({openLibrary:async()=>{loads++}},false,false,life);
    screen('Workspace');await tick();
    screen('Workspace').onSelect('space');
    screen('SpaceScreen').onOpen('resources');await tick();
    const form={kind:'PODCAST',draft:{title:'Test',description:'Fictif',link:''}};
    screen('ResourcePanel').pick(form);
    life.state.step='locked';
    screen('LockedScreen',false);
    const file={name:'demo.mp3'};
    finish({canceled:outcome==='cancel',result:file});await tick();
    life.state.step='verified';
    if(outcome==='different')life.state.identity.userId=44;
    if(outcome==='revoked')life.state.approved=false;
    screen('Workspace',false);await tick();
    if(outcome==='same'||outcome==='cancel'){
      const panel=screen('ResourcePanel');
      assert.deepEqual(panel.initial,form);
      assert.equal(panel.file,outcome==='cancel'?undefined:file);
      assert.equal(loads,2);
    }else{
      assert.equal(screen('ResourcePanel',false),undefined);
      assert.equal(loads,1);
      if(outcome==='different'){
        screen('Workspace').onSelect('space');
        screen('SpaceScreen').onOpen('resources');await tick();
        assert.equal(screen('ResourcePanel').initial,undefined);
        assert.equal(screen('ResourcePanel').file,undefined);
      }
    }
  }
});
test('profile returns to its source and forwards a conflict without discarding edits',async()=>{
  const presentation={bio:'Test',country:'Bénin',specialty:'Démo',languages:['fr'],years_of_experience:3};
  const calls=[];
  const screen=app({savePresentation:async(base,next)=>{calls.push({base,next});throw Error('conflict')}},
    false,false,{presentation});
  screen('Workspace');await tick();
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('profile');
  const editor=screen('ProfileScreen');
  assert.equal(editor.profile,presentation);
  assert.equal(editor.heading,'Espace');
  const next={...presentation,languages:['fr','en']};
  editor.onSave(presentation,next);await tick();
  assert.deepEqual(calls,[{base:presentation,next}]);
  assert.equal(screen('ProfileScreen').error,'conflict');
  screen('ProfileScreen').onBack();
  screen('SpaceScreen').onOpen('application');
  screen('ApplicationScreen').onOpenProfile();
  assert.equal(screen('ProfileScreen').heading,'Mon dossier');
  screen('ProfileScreen').onBack();
  assert.ok(screen('ApplicationScreen'));
});
test('pricing forwards the displayed base for both roles and reloads without a second save',async()=>{
  for(const role of ['PROFESSIONAL','VOLUNTEER']){
    const pricing={currency:'XOF',normal:'5000.00',current:'5000.00',promo:null,until:null,enabled:false,active:false,chat:'FREE'};
    const life={role,pricing};
    const calls=[];
    const screen=app({savePrice:async(base,change)=>{calls.push({base,change});throw Error('conflict')},
      refresh:async()=>{life.state.pricing={...pricing}}},false,false,life);
    screen('Workspace');await tick();
    screen('Workspace').onSelect('space');
    screen('SpaceScreen').onOpen('pricing');
    const editor=screen('PricingScreen');
    assert.equal(editor.pricing,pricing);
    assert.equal(editor.role,role);
    const change=role==='VOLUNTEER'?{chat:'FREEMIUM'}:{normal:'6500.00'};
    editor.onSave(pricing,change);await tick();
    assert.equal(screen('PricingScreen').error,'conflict');
    screen('PricingScreen').onReload();await tick();
    assert.notEqual(screen('PricingScreen').pricing,pricing);
    assert.deepEqual(calls,[{base:pricing,change}]);
    screen('PricingScreen').onBack();
    assert.ok(screen('SpaceScreen'));
  }
});
test('notification settings open explicitly and return to a fresh inbox',async()=>{
  const calls=[];
  const screen=app({openNotices:async()=>{calls.push('inbox')},noticePreferences:async key=>{calls.push(key)}});
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('notices');await tick();
  screen('NoticesScreen').onOpenSettings();await tick();
  screen('NoticeSettingsScreen').onToggle('messages');await tick();
  screen('NoticeSettingsScreen').onBack();await tick();
  assert.ok(screen('NoticesScreen'));
  assert.deepEqual(calls,['inbox',undefined,'messages','inbox']);
});
test('a live arrival during refresh survives and an old center cannot navigate after account replacement',async()=>{
  const life={role:'VOLUNTEER'};
  let arrive,finish;
  const calls=[];
  const screen=app({watchNotices:fn=>{arrive=fn},openNotices:()=>new Promise(resolve=>finish=resolve),
    openInbox:async()=>calls.push('messages'),openGroups:async()=>calls.push('groups')},false,false,life);
  screen('Workspace');await tick();
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('notices');
  arrive();finish();await tick();
  life.state.notices={items:[{id:1,target:'groups'},{id:2,target:'messages'}]};
  const center=screen('NoticesScreen');
  assert.equal(center.fresh,true);
  center.onOpen(1);
  center.onOpen(8);
  assert.deepEqual(calls,[]);
  center.onOpen(2);await tick();
  assert.deepEqual(calls,['messages']);
  life.state.step='locked';
  center.onOpen(2);await tick();
  assert.deepEqual(calls,['messages']);
});
test('the notice screen marks only a visible unread item on its original page',async()=>{
  const life={},calls=[];
  const screen=app({openNotices:async(page,id)=>{
    calls.push([page,id]);
    life.state.notices={page,items:[{id:9,read:false},{id:12,read:true}]};
  }},false,false,life);
  screen('Workspace');await tick();
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('notices');await tick();
  screen('NoticesScreen').onOpenPage(3);await tick();
  const center=screen('NoticesScreen');
  center.onMarkRead(12);
  center.onMarkRead(4);
  center.onMarkRead(9);await tick();
  assert.deepEqual(calls,[[1,undefined],[3,undefined],[3,9]]);
});
test('an unconfirmed claim stays open, cannot be resent and routes to the claims list',async()=>{
  let count=0;
  const screen=app({fileClaim:async()=>{count++;throw Error('claim-check')}});
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('earnings');await tick();
  screen('EarningsScreen').onClaim({id:14,currency:'XOF',gross:'1000'});
  screen('NewClaimScreen').onSubmit({operation:14});await tick();
  const form=screen('NewClaimScreen');
  assert.equal(form.error,'claim-check');
  form.onSubmit({operation:14});await tick();
  assert.equal(count,1);
  form.onOpenClaims();await tick();
  assert.ok(screen('ClaimsScreen'));
});

test('agenda opens history, changes filter and returns from detail to the same page', async()=>{
  const life={};
  const screen=app({openAgenda:async()=>{},openHistory:async(filter,page,id)=>{
    if(id)life.state.historyEntry={id,code:filter};
    else life.state.history={filter,page,entries:[{id:7}]};
  }},false,false,life);
  screen('Workspace').onSelect('agenda');await tick();
  screen('AgendaScreen').onHistory();await tick();
  screen('HistoryScreen').onOpen('NO_SHOW',2);await tick();
  screen('HistoryScreen').onOpenEntry(7);await tick();
  assert.equal(screen('HistoryEntryScreen').entry.code,'NO_SHOW');
  screen('HistoryEntryScreen').onBack();
  assert.equal(screen('HistoryScreen').history.page,2);
  screen('HistoryScreen').onBack();
  assert.equal(screen('AgendaScreen').kind,'consultations');
});

test('activity opens from Space, clears the previous year on month change and returns to Space',async()=>{
  const life={};
  const screen=app({openActivity:async month=>{
    if(month==='2024-12')throw Error('offline');
    life.state.activity={activity:{month},series:{year:2025}};
  }},false,false,life);
  screen('Workspace').onSelect('space');
  await tick();
  assert.ok(screen('SpaceScreen').pages.includes('activity'));
  screen('SpaceScreen').onOpen('activity');await tick();
  assert.equal(screen('ActivityScreen').year.year,2025);
  screen('ActivityScreen').onOpenMonth('2024-12');await tick();
  const failed=screen('ActivityScreen');
  assert.equal(failed.error,'offline');
  assert.equal(failed.year,undefined);
  assert.equal(failed.activity,undefined);
  failed.onBack();
  assert.ok(screen('SpaceScreen'));
});

test('account keeps profile and notification settings inside the privacy route',async()=>{
  const calls=[];
  const screen=app({noticePreferences:async key=>calls.push(key)},false,false,{presentation:{bio:'Test'}});
  screen('Workspace');await tick();
  screen('Workspace').onSelect('space');
  assert.ok(screen('SpaceScreen').pages.includes('account'));
  screen('SpaceScreen').onOpen('account');
  screen('AccountScreen').onOpenProfile();
  screen('ProfileScreen').onBack();
  screen('AccountScreen').onOpenNoticeSettings();await tick();
  screen('NoticeSettingsScreen').onToggle('messages');await tick();
  screen('NoticeSettingsScreen').onBack();
  assert.deepEqual(calls,[undefined,'messages']);
  screen('AccountScreen').onBack();
  assert.ok(screen('SpaceScreen'));
});

test('volunteer account omits missing profile and links to credentials',async()=>{
  const screen=app({},false,false,{role:'VOLUNTEER'});
  screen('Workspace');await tick();
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('account');
  const account=screen('AccountScreen');
  assert.equal(account.role,'VOLUNTEER');
  assert.equal(account.onOpenProfile,undefined);
  account.onOpenApplication();
  screen('ApplicationScreen').onOpenDocuments();
  screen('DocumentsScreen').onBack();
  assert.ok(screen('ApplicationScreen'));
});

test('absence always starts with dates and reloads slots on return',async()=>{
  const life={};
  const calls=[];
  const screen=app({openAgenda:async kind=>calls.push(kind),absence:async(range,ids)=>{
    life.state.absence={check:{range},result:ids?{closed:1,left:0}:undefined};
  }},false,false,life);
  screen('Workspace');await tick();
  screen('Workspace').onSelect('agenda');await tick();
  screen('AgendaScreen').onOpen('slots',1);await tick();
  screen('AgendaScreen').onAbsence();
  const range={from:1,to:2};
  screen('AbsenceScreen').onCheck(range);await tick();
  assert.deepEqual(screen('AbsenceScreen').check.range,range);
  screen('AbsenceScreen').onApply(range,[1]);await tick();
  assert.equal(screen('AbsenceScreen').result.closed,1);
  screen('AbsenceScreen').onBack();await tick();
  assert.equal(calls.at(-1),'slots');
  screen('AgendaScreen').onAbsence();
  assert.equal(screen('AbsenceScreen').result,undefined);
});

test('group report guards double presses and dismissal, leaving the draft intact',async()=>{
  const row={id:3,channel:'channel',live:true,archived:false,members:[4]};
  const sent=[];
  const screen=app({
    openGroups(){this.snapshot().groups={rows:[row],contacts:[]};},
    openGroupThread(id){this.snapshot().groups.thread={id,messages:[]};},
    selectReport:(_,channel,id)=>({channel,message:{id},current:()=>true,submit:async reason=>{sent.push(reason);}}),
  });
  screen('Workspace').onSelect('space');
  screen('SpaceScreen').onOpen('groups');await tick();
  screen('GroupsScreen').onOpen(3);
  screen('GroupScreen').onOpenThread();await tick();
  screen('GroupConversationScreen').onChangeDraft('Brouillon');
  screen('GroupConversationScreen').onReport('m');
  const report=screen('ReportScreen');
  assert.equal(report.message.id,'m');
  assert.equal(sent.length,0);
  report.onSubmit('Contenu inapproprié');
  report.onSubmit('Contenu inapproprié');
  await tick();
  assert.equal(screen('ReportScreen').done,true);
  screen('ReportScreen').onBack();
  report.onSubmit('Contenu inapproprié');
  assert.deepEqual(sent,['Contenu inapproprié']);
  assert.equal(screen('GroupConversationScreen').draft,'Brouillon');
});

test('closing a reviewed file returns to the people list only after confirmation',async()=>{
  const life={};
  const closed=[];
  const screen=app({
    openLinks:async()=>{life.state.links={page:1,rows:[{id:5,label:'Alias',pending:false}]};},
    openShared:async id=>{life.state.shared={id,file:{entries:[],results:[]}};},
    closeLink:async id=>{closed.push(id);life.state.shared=undefined;life.state.links={rows:[],page:1};},
  },false,false,life);
  screen('Workspace');await tick();
  screen('Workspace').onSelect('people');await tick();
  screen('PeopleScreen').onOpenPerson(5);await tick();
  assert.deepEqual(closed,[]);
  screen('PersonScreen').onClose();await tick();
  assert.deepEqual(closed,[5]);
  assert.equal(screen('PeopleScreen').done,'close');
});

test('write from a file opens its conversation and back rereads the original file',async()=>{
  const life={},reads=[];
  const screen=app({
    openLinks:async(page=1)=>{life.state.links={page,rows:[{id:5,label:'Alias',pending:false}]};},
    openShared:async id=>{reads.push(id);life.state.shared={id,file:{entries:[],results:[]}};},
    openPersonChat:async id=>{assert.equal(id,5);life.state.chat={thread:{id:'thread'},messages:[]};},
  },false,false,life);
  screen('Workspace');await tick();
  screen('Workspace').onSelect('people');await tick();
  screen('PeopleScreen').onOpenPerson(5);await tick();
  screen('PersonScreen').onWrite();await tick();
  assert.equal(screen('Conversation').id,'thread');
  screen('Conversation').back();await tick();
  assert.equal(screen('PersonScreen').person.id,5);
  assert.deepEqual(reads,[5,5]);
});

test('the 2027 opening shows before unlocking and never covers the workspace',()=>{
  for(const step of ['loading','login','locked']){
    const screen=app({step,opening:'show'});
    assert.equal(typeof screen('Opening2027').onFinish,'function',step);
  }
  assert.equal(app({step:'locked',opening:'show'})('LockedScreen',false),undefined);
  assert.ok(app({step:'locked',opening:'done'})('LockedScreen'));
  assert.equal(app({step:'locked',opening:'done'})('Opening2027',false),undefined);
  const workspace=app({opening:'show'});
  assert.ok(workspace('Workspace'));
  assert.equal(workspace('Opening2027',false),undefined);
  assert.equal(app({step:'code',opening:'show'})('Opening2027',false),undefined);
});
