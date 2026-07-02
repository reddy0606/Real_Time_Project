pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                git 'https://github.com/reddy0606/Real_Time_Project.git'
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm install'
            }
        }

        stage('Install Playwright Browsers') {
            steps {
                sh 'npx playwright install'
            }
        }

        stage('Run Tests') {
            steps {
                sh 'npx playwright test'
            }
        }

        stage('Archive Reports') {
            steps {
                archiveArtifacts artifacts: 'artifacts/**/*', fingerprint: true
            }
        }
    }
}
