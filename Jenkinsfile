pipeline {
  agent any

  environment {
    DEPLOY_USER = 'jgrando'
    DEPLOY_HOST = '127.0.0.1'
    SSH_KEY = '/opt/jenkins-home/.ssh/id_ed25519_deploy'
  }

  options {
    buildDiscarder(logRotator(numToKeepStr: '10'))
    disableConcurrentBuilds()
    skipDefaultCheckout()
    timestamps()
    timeout(time: 15, unit: 'MINUTES')
  }

  triggers {
    githubPush()
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install') {
      steps {
        sh 'npm ci --no-audit'
      }
    }

    stage('Test') {
      steps {
        sh 'npx ng test --watch=false'
      }
    }

    stage('Build Production') {
      steps {
        sh 'npm run build'
      }
    }

    stage('Security Bundle Check') {
      steps {
        sh '''
          set -eu
          if grep -rnE "(STAC_API_KEY|CRJ_API_KEY|sk-[A-Za-z0-9]{16,}|bypassSecurityTrustHtml)" dist/creatingj-web/browser/; then
            echo "ERRO: padrao proibido encontrado no bundle de producao!" >&2
            exit 1
          fi
        '''
      }
    }

    stage('Deploy') {
      steps {
        sh '''
          set -eu
          case "${BUILD_NUMBER:-}" in
            ''|*[!0-9]*) echo 'BUILD_NUMBER must be numeric' >&2; exit 1 ;;
          esac

          deploy_root='/var/www/creatingj/web'
          release="$deploy_root/releases/$BUILD_NUMBER"
          current="$deploy_root/current"
          next_link="$deploy_root/.current.$BUILD_NUMBER.next"

          test -d dist/creatingj-web/browser
          install -d -m 0755 "$release"
          cp -r dist/creatingj-web/browser/. "$release/"
          chmod -R a+rX "$release"

          ln -s "releases/$BUILD_NUMBER" "$next_link"
          mv -Tf "$next_link" "$current"

          echo "CreatingJ Web deployed to $release"
        '''
      }
    }
  }

  post {
    always {
      archiveArtifacts artifacts: 'dist/creatingj-web/browser/**', allowEmptyArchive: true
    }
  }
}
