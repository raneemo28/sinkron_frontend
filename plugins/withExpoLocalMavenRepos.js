const { withSettingsGradle } = require('@expo/config-plugins');

const LOCAL_MAVEN_REPOS_BLOCK = `
dependencyResolutionManagement {
  repositoriesMode.set(RepositoriesMode.PREFER_SETTINGS)
  repositories {
    google()
    mavenCentral()
    maven { url 'https://dl.google.com/dl/android/maven2/' }
    maven { url 'https://www.jitpack.io' }
    def nodeModules = new File(rootDir.getAbsoluteFile().getParentFile().getAbsolutePath() + "/node_modules")
    if (nodeModules.exists()) {
      nodeModules.eachDir { moduleDir ->
        def localMaven = new File(moduleDir, "local-maven-repo")
        if (localMaven.exists() && localMaven.isDirectory()) {
          maven { url localMaven }
        }
      }
    }
  }
}
`;

const LOCAL_PROPERTIES_BLOCK = `
def sdkPath = System.getenv('ANDROID_HOME') ?: System.getenv('ANDROID_SDK_ROOT')
if (sdkPath) {
  def localProps = new File(rootDir.getAbsoluteFile().getParentFile().getAbsolutePath() + "/android/local.properties")
  if (!localProps.exists()) {
    localProps.text = "sdk.dir=" + sdkPath + "\\n"
    println "[settings.gradle] Created local.properties with sdk.dir=" + sdkPath
  }
}
`;

function withLocalMavenRepos(config) {
  return withSettingsGradle(config, (config) => {
    if (config.modResults.contents.includes('local-maven-repo')) {
      return config;
    }

    let contents = config.modResults.contents;

    if (!contents.includes('local-maven-repo')) {
      contents = contents.replace(
        /rootProject\.name\s*=\s*['"][^'"]+['"]/,
        `rootProject.name = 'Sinkron'\n\n${LOCAL_MAVEN_REPOS_BLOCK.trim()}\n${LOCAL_PROPERTIES_BLOCK.trim()}`
      );
    }

    if (!contents.includes('local.properties')) {
      contents = contents.replace(
        /rootProject\.name\s*=\s*['"][^'"]+['"]/,
        `rootProject.name = 'Sinkron'\n\n${LOCAL_PROPERTIES_BLOCK.trim()}`
      );
    }

    config.modResults.contents = contents;
    return config;
  });
}

function withExpoLocalMavenRepos(config) {
  return withLocalMavenRepos(config);
}

module.exports = withExpoLocalMavenRepos;
