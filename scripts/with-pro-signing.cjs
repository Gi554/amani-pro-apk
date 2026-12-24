const {withAppBuildGradle}=require('expo/config-plugins');

// The release is signed only with the permanent key. Without it, Gradle refuses to package.
const config=`amaniPro {
            def keystore = System.getenv('AMANI_PRO_KEYSTORE_FILE')
            if (keystore) {
                storeFile file(keystore)
                storeType 'PKCS12'
                storePassword System.getenv('AMANI_PRO_KEYSTORE_PASSWORD')
                keyAlias 'amani-pro'
                keyPassword System.getenv('AMANI_PRO_KEYSTORE_PASSWORD')
            } else {
                // Otherwise Gradle would silently produce an unsigned APK.
                gradle.taskGraph.whenReady { graph ->
                    if (graph.allTasks.any { it.path in [':app:packageRelease', ':app:packageReleaseBundle', ':app:signReleaseBundle'] }) {
                        throw new GradleException('Amani Pro release signing key is missing. See SIGNING.md')
                    }
                }
            }
        }
        `;
const release=/(\n[ \t]*release \{[^}]*?signingConfig signingConfigs\.)debug/;

function inject(source){
  if(source.includes('AMANI_PRO_KEYSTORE_FILE'))return source;
  const marker=/(signingConfigs \{\s*)(debug \{)/;
  if(!marker.test(source)||!release.test(source))throw Error('Android signing template not found');
  return source.replace(marker,(_,open,debug)=>open+config+debug).replace(release,(_,start)=>start+'amaniPro');
}
module.exports=expo=>withAppBuildGradle(expo,mod=>{
  mod.modResults.contents=inject(mod.modResults.contents);
  return mod;
});
module.exports.inject=inject;
