const {withAppBuildGradle}=require('expo/config-plugins');

// Only non-packaging checks may use the placeholder. All other builds need a fresh code.
const replacement=`versionCode = ({ ->
            def tasks = gradle.startParameter.taskNames
            def checkOnly = tasks.empty || gradle.startParameter.dryRun || tasks.every { it in [
                ':amani-voice:compileReleaseKotlin', ':app:processReleaseMainManifest',
                ':app:validateSigningRelease',
                'clean', 'help', 'tasks'
            ] }
            if (checkOnly && !rootProject.file('.amani-version').exists()) return 2
            if (project.providers.gradleProperty("org.gradle.configuration-cache").orNull == "true" || gradle.startParameter.isConfigurationCacheRequested()) {
                throw new GradleException("Amani Pro requires --no-configuration-cache")
            }
            def result = project.providers.exec {
                workingDir rootProject.projectDir.parentFile
                commandLine 'node', 'scripts/android-version.cjs', 'gradle'
            }
            return result.standardOutput.asText.get().trim().toInteger()
        }).call()`;

function inject(source){
  const marker=/^([ \t]*)versionCode\s+\d+\s*$/m;
  if(source.includes("scripts/android-version.cjs"))return source;
  if(!marker.test(source))throw Error('Android versionCode not found');
  return source.replace(marker,(_,indent)=>indent+replacement);
}
module.exports=config=>withAppBuildGradle(config,mod=>{
  mod.modResults.contents=inject(mod.modResults.contents);
  return mod;
});
module.exports.inject=inject;
