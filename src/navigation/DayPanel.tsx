import {WorkspaceFrame,type WorkspaceFrameProps} from '../components';

// The profile remains editable before approval, without exposing the work tabs.
export function Workspace({approved,...props}:WorkspaceFrameProps&{approved:boolean}){
  return approved?<WorkspaceFrame {...props}/>:<>{props.children}</>;
}
