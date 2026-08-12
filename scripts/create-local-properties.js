const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const sdkPath = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
if (!sdkPath) {
  console.error('ANDROID_HOME or ANDROID_SDK_ROOT environment variable is not set');
  process.exit(1);
}

const GRADLE_VERSION = '8.13';

function patchBuildGradle(projectRoot) {
  const buildGradlePath = path.join(projectRoot, 'android', 'build.gradle');
  if (!fs.existsSync(buildGradlePath)) {
    console.warn('build.gradle not found, skipping patch');
    return;
  }

  let contents = fs.readFileSync(buildGradlePath, 'utf8');
  if (!contents.includes('ensureLocalProperties')) {
    const ensureBlock = [
      'def ensureLocalProperties = {',
      '  def sdkPath = System.getenv(\'ANDROID_HOME\') ?: System.getenv(\'ANDROID_SDK_ROOT\')',
      '  if (!sdkPath) {',
      '    def existingProps = new File(rootDir, \'local.properties\')',
      '    if (existingProps.exists()) {',
      '      def props = new Properties()',
      '      existingProps.withInputStream { props.load(it) }',
      '      sdkPath = props.getProperty(\'sdk.dir\')',
      '    }',
      '  }',
      '  if (!sdkPath) {',
      '    def commonPaths = [',
      '      "${System.getProperty(\'user.home\')}/AppData/Local/Android/Sdk",',
      '      "C:/Users/Asus/AppData/Local/Android/Sdk"',
      '    ]',
      '    for (p in commonPaths) {',
      '      if (new File(p).exists()) {',
      '        sdkPath = p',
      '        break',
      '      }',
      '    }',
      '  }',
      '  if (sdkPath) {',
      '    def localProps = new File(rootDir, \'local.properties\')',
      '    if (!localProps.exists()) {',
      '      localProps.text = "sdk.dir=${sdkPath.replace(\'\\\\\', \'/\')}\\n"',
      '      println "[build.gradle] Created local.properties with sdk.dir=${sdkPath}"',
      '    }',
      '  }',
      '}',
      'ensureLocalProperties()',
      ''
    ].join('\n');

    contents = contents.replace(
      /\/\/ Top-level build file[\s\S]*?\n\n/,
      (match) => match + ensureBlock
    );
    fs.writeFileSync(buildGradlePath, contents, { encoding: 'utf8' });
    console.log('Patched build.gradle with ensureLocalProperties');
  }

  if (!contents.includes('local-maven-repo')) {
    const allprojectsBlock = [
      'allprojects {',
      '  repositories {',
      '    google()',
      '    mavenCentral()',
      '    maven { url \'https://www.jitpack.io\' }',
      '    def nodeModules = new File(rootDir, \'node_modules\')',
      '    if (nodeModules.exists()) {',
      '      nodeModules.eachDir { moduleDir ->',
      '        def localMaven = new File(moduleDir, \'local-maven-repo\')',
      '        if (localMaven.exists() && localMaven.isDirectory()) {',
      '          maven { url localMaven }',
      '        }',
      '      }',
      '    }',
      '  }',
      '}',
      ''
    ].join('\n');

    const startMarker = 'allprojects {';
    const startIndex = contents.indexOf(startMarker);
    if (startIndex !== -1) {
      let braceCount = 0;
      let blockStart = startIndex;
      let blockEnd = -1;
      for (let i = startIndex; i < contents.length; i++) {
        if (contents[i] === '{') {
          if (blockStart === startIndex) {
            blockStart = i;
          }
          braceCount++;
        }
        if (contents[i] === '}') {
          braceCount--;
          if (braceCount === 0) {
            blockEnd = i + 1;
            break;
          }
        }
      }
      if (blockStart !== -1 && blockEnd !== -1) {
        contents = contents.substring(0, blockStart) + '\n' + allprojectsBlock + contents.substring(blockEnd);
        fs.writeFileSync(buildGradlePath, contents, { encoding: 'utf8' });
        console.log('Patched build.gradle allprojects with local maven repos');
      }
    }
  }
}

function patchGradleProperties(projectRoot) {
  const gradlePropsPath = path.join(projectRoot, 'android', 'gradle.properties');
  if (!fs.existsSync(gradlePropsPath)) {
    console.warn('gradle.properties not found, skipping patch');
    return;
  }

  let contents = fs.readFileSync(gradlePropsPath, 'utf8');
  if (!contents.includes('android.experimental.extractAnnotations')) {
    contents = contents.trimEnd() + '\nandroid.experimental.extractAnnotations=false\n';
    fs.writeFileSync(gradlePropsPath, contents, { encoding: 'utf8' });
    console.log('Patched gradle.properties to disable extractAnnotations');
  }
}

function patchExtractDebugAnnotations(projectRoot) {
  const buildGradlePath = path.join(projectRoot, 'android', 'build.gradle');
  if (!fs.existsSync(buildGradlePath)) {
    console.warn('build.gradle not found, skipping patch');
    return;
  }

  let contents = fs.readFileSync(buildGradlePath, 'utf8');
  if (!contents.includes('extractDebugAnnotations')) {
    const disableBlock = [
      'allprojects {',
      '  afterEvaluate { project ->',
      '    project.tasks.whenTaskAdded { task ->',
      '      if (task.name == \'extractDebugAnnotations\') {',
      '        task.doFirst {',
      '          def typedefFile = new File(project.buildDir, "intermediates/annotations_typedef_file/debug/extractDebugAnnotations/typedefs.txt")',
      '          typedefFile.parentFile.mkdirs()',
      '          typedefFile.text = ""',
      '        }',
      '        task.dependsOn.clear()',
      '      }',
      '    }',
      '  }',
      '}',
      ''
    ].join('\n');

    contents = contents.replace(
      /apply plugin: "expo-root-project"/,
      disableBlock + 'apply plugin: "expo-root-project"'
    );
    fs.writeFileSync(buildGradlePath, contents, { encoding: 'utf8' });
    console.log('Patched build.gradle to make extractDebugAnnotations a no-op');
  }
}

function patchSettingsGradle(projectRoot) {
  const settingsGradlePath = path.join(projectRoot, 'android', 'settings.gradle');
  if (!fs.existsSync(settingsGradlePath)) {
    console.warn('settings.gradle not found, skipping patch');
    return;
  }

  let contents = fs.readFileSync(settingsGradlePath, 'utf8');

  if (contents.includes('rootDir.getAbsoluteFile().getParentFile()')) {
    contents = contents.replace(/rootDir\.getAbsoluteFile\(\)\.getParentFile\(\)\.getAbsolutePath\(\)/g, 'rootDir.getParentFile()');
    fs.writeFileSync(settingsGradlePath, contents, { encoding: 'utf8' });
    console.log('Patched settings.gradle path construction');
  }

  if (contents.includes('rootDir.getParentFile() + "/node_modules"')) {
    contents = contents.replace(/new File\(rootDir\.getParentFile\(\)\s*\+\s*"\/node_modules"\)/g, 'new File(rootDir.getParentFile(), "node_modules")');
    fs.writeFileSync(settingsGradlePath, contents, { encoding: 'utf8' });
    console.log('Patched settings.gradle nodeModules path');
  }

  if (contents.includes('RepositoriesMode.PREFER_SETTINGS')) {
    contents = contents.replace(/RepositoriesMode\.PREFER_SETTINGS/g, 'RepositoriesMode.PREFER_PROJECT');
    fs.writeFileSync(settingsGradlePath, contents, { encoding: 'utf8' });
    console.log('Changed settings.gradle to PREFER_PROJECT');
  }

  if (contents.includes('def sdkPath = System.getenv') && !contents.includes('WARNING: ANDROID_HOME not set')) {
    const oldSdkBlock = `def sdkPath = System.getenv('ANDROID_HOME') ?: System.getenv('ANDROID_SDK_ROOT')
if (sdkPath) {
  def localProps = new File(rootDir.getParentFile() + "/android/local.properties")
  if (!localProps.exists()) {
    localProps.text = "sdk.dir=" + sdkPath + "\\n"
    println "[settings.gradle] Created local.properties with sdk.dir=" + sdkPath
  }
}`;

    const newSdkBlock = [
      'def sdkPath = System.getenv(\'ANDROID_HOME\') ?: System.getenv(\'ANDROID_SDK_ROOT\')',
      'if (!sdkPath) {',
      '  def existingProps = new File(rootDir, \'local.properties\')',
      '  if (existingProps.exists()) {',
      '    def props = new Properties()',
      '    existingProps.withInputStream { props.load(it) }',
      '    sdkPath = props.getProperty(\'sdk.dir\')',
      '  }',
      '}',
      'if (!sdkPath) {',
      '  def commonPaths = [',
      '    "${System.getProperty(\'user.home\')}/AppData/Local/Android/Sdk",',
      '    "C:/Users/Asus/AppData/Local/Android/Sdk"',
      '  ]',
      '  for (p in commonPaths) {',
      '    if (new File(p).exists()) {',
      '      sdkPath = p',
      '      break',
      '    }',
      '  }',
      '}',
      'if (sdkPath) {',
      '  def localProps = new File(rootDir, \'local.properties\')',
      '  if (!localProps.exists()) {',
      '    localProps.text = "sdk.dir=${sdkPath.replace(\'\\\\\', \'/\')}\\n"',
      '    println "[settings.gradle] Created local.properties with sdk.dir=${sdkPath}"',
      '  }',
      '} else {',
      '  println "[settings.gradle] WARNING: ANDROID_HOME not set and SDK not found at common paths"',
      '}'
    ].join('\n');

    contents = contents.replace(oldSdkBlock, newSdkBlock);
    fs.writeFileSync(settingsGradlePath, contents, { encoding: 'utf8' });
    console.log('Improved settings.gradle SDK block');
  }
}

function patchOnnxruntimeBuildGradle(projectRoot) {
  const onnxBuildGradlePath = path.join(projectRoot, 'node_modules', 'onnxruntime-react-native', 'android', 'build.gradle');
  if (!fs.existsSync(onnxBuildGradlePath)) {
    console.warn('onnxruntime-react-native build.gradle not found, skipping patch');
    return;
  }

  let contents = fs.readFileSync(onnxBuildGradlePath, 'utf8');
  if (contents.includes('latest.integration')) {
    contents = contents.replace(/latest\.integration/g, '1.24.3');
    fs.writeFileSync(onnxBuildGradlePath, contents, { encoding: 'utf8' });
    console.log('Patched onnxruntime-react-native build.gradle to use fixed version 1.16.0');
  }
}

try {
  console.log('Running expo prebuild...');
  execSync('npx expo prebuild --platform android', { stdio: 'inherit' });

  const projectRoot = process.cwd();

  const gradleWrapperPath = path.join(projectRoot, 'android', 'gradle', 'wrapper', 'gradle-wrapper.properties');
  if (fs.existsSync(gradleWrapperPath)) {
    let contents = fs.readFileSync(gradleWrapperPath, 'utf8');
    const gradlePattern = /gradle-\d+\.\d+\.\d+-(?:all|bin)\.zip/;
    const targetGradle = `gradle-${GRADLE_VERSION}-all.zip`;
    if (!gradlePattern.test(contents) || !contents.includes(targetGradle)) {
      contents = contents.replace(gradlePattern, targetGradle);
      fs.writeFileSync(gradleWrapperPath, contents, { encoding: 'utf8' });
      console.log(`Restored gradle wrapper to ${GRADLE_VERSION}`);
    }
  }

  patchBuildGradle(projectRoot);
  patchSettingsGradle(projectRoot);
  patchGradleProperties(projectRoot);
  patchExtractDebugAnnotations(projectRoot);
  patchOnnxruntimeBuildGradle(projectRoot);

  const localPropsPath = path.join(projectRoot, 'android', 'local.properties');
  const forwardSlashPath = sdkPath.replace(/\\/g, '/');
  fs.writeFileSync(localPropsPath, `sdk.dir=${forwardSlashPath}\n`, { encoding: 'utf8' });
  console.log(`Created ${localPropsPath} with sdk.dir=${forwardSlashPath}`);

  console.log('Running gradle assembleDebug...');
  execSync('cd android && .\\gradlew.bat clean', { stdio: 'inherit' });
  
  const cxxDirs = [
    path.join(projectRoot, 'node_modules', 'onnxruntime-react-native', 'android', '.cxx'),
    path.join(projectRoot, 'android', '.cxx')
  ];
  for (const cxxDir of cxxDirs) {
    if (fs.existsSync(cxxDir)) {
      fs.rmSync(cxxDir, { recursive: true, force: true });
      console.log(`Cleaned ${cxxDir}`);
    }
  }
  
  execSync('cd android && .\\gradlew.bat assembleDebug', { stdio: 'inherit' });

  console.log('Build successful! APK is at android/app/build/outputs/apk/debug/app-debug.apk');
  console.log('To install on a device: adb install -r android/app/build/outputs/apk/debug/app-debug.apk');
} catch (err) {
  console.error('Build failed:', err.message);
  process.exit(1);
}
