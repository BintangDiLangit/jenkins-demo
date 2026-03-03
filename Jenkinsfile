pipeline {
    agent any

    environment {
        SERVER_SSH_CREDENTIALS_ID       = 'server-ssh-credentials-id'
        DEPLOYMENT_SERVER_CREDENTIALS_ID = 'deployment-server-ip'
        DEPLOYMENT_USER_CREDENTIALS_ID   = 'deployment-server-user'
        DEPLOYMENT_PATH                 = '/home/aira/www/test-jenkins-dew'
        DEPLOYMENT_PATH_DEV             = '/home/aira/www/test-jenkins-dew-dev'
        PROJECT_NAME                    = 'test-jenkins-dew'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
                echo "Code checked out — branch: ${env.BRANCH_NAME ?: env.GIT_BRANCH}"
            }
        }

        stage('Build Docker') {
            steps {
                sh '''
                    echo "Building backend image..."
                    docker build -t ${PROJECT_NAME}-backend:${BUILD_NUMBER} -f backend/Dockerfile ./backend
                    echo "Saving backend image..."
                    docker save ${PROJECT_NAME}-backend:${BUILD_NUMBER} | gzip > backend-image-${BUILD_NUMBER}.tar.gz
                    ls -la backend-image-${BUILD_NUMBER}.tar.gz
                '''
            }
        }

        stage('Deploy CPU — Prod') {
            when {
                expression {
                    def b = env.BRANCH_NAME ?: env.GIT_BRANCH ?: ''
                    return b == 'main' || b == 'origin/main'
                }
            }
            steps {
                withCredentials([
                    sshUserPrivateKey(credentialsId: "${SERVER_SSH_CREDENTIALS_ID}", keyFileVariable: 'SSH_KEY'),
                    string(credentialsId: "${DEPLOYMENT_SERVER_CREDENTIALS_ID}", variable: 'DEPLOYMENT_SERVER'),
                    string(credentialsId: "${DEPLOYMENT_USER_CREDENTIALS_ID}", variable: 'DEPLOYMENT_USER'),
                ]) {
                    sh '''
                        set -e
                        echo "Creating prod deployment directory..."
                        ssh -i $SSH_KEY -o StrictHostKeyChecking=no ${DEPLOYMENT_USER}@${DEPLOYMENT_SERVER} "mkdir -p ${DEPLOYMENT_PATH}"

                        echo "Transferring Docker image and compose file..."
                        scp -i $SSH_KEY -o StrictHostKeyChecking=no backend-image-${BUILD_NUMBER}.tar.gz ${DEPLOYMENT_USER}@${DEPLOYMENT_SERVER}:${DEPLOYMENT_PATH}/
                        scp -i $SSH_KEY -o StrictHostKeyChecking=no deploy/docker-compose.prod.yml ${DEPLOYMENT_USER}@${DEPLOYMENT_SERVER}:${DEPLOYMENT_PATH}/docker-compose.yml

                        echo "Loading image and deploying prod..."
                        ssh -i $SSH_KEY -o StrictHostKeyChecking=no ${DEPLOYMENT_USER}@${DEPLOYMENT_SERVER} "
                            set -e
                            cd ${DEPLOYMENT_PATH}
                            gunzip -c backend-image-${BUILD_NUMBER}.tar.gz | docker load
                            docker tag ${PROJECT_NAME}-backend:${BUILD_NUMBER} ${PROJECT_NAME}-backend:latest
                            rm -f backend-image-${BUILD_NUMBER}.tar.gz
                            docker compose down --remove-orphans || true
                            docker compose up -d --force-recreate
                            sleep 5
                            docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
                            curl -sf http://localhost:5001/health && echo ' Prod backend healthy' || echo ' Health check pending...'
                            echo 'Prod deployment completed.'
                        "
                    '''
                }
            }
        }

        stage('Deploy CPU — Dev') {
            when {
                expression {
                    def b = env.BRANCH_NAME ?: env.GIT_BRANCH ?: ''
                    return b == 'dev' || b == 'origin/dev'
                }
            }
            steps {
                withCredentials([
                    sshUserPrivateKey(credentialsId: "${SERVER_SSH_CREDENTIALS_ID}", keyFileVariable: 'SSH_KEY'),
                    string(credentialsId: "${DEPLOYMENT_SERVER_CREDENTIALS_ID}", variable: 'DEPLOYMENT_SERVER'),
                    string(credentialsId: "${DEPLOYMENT_USER_CREDENTIALS_ID}", variable: 'DEPLOYMENT_USER'),
                ]) {
                    sh '''
                        set -e
                        echo "Creating dev deployment directory..."
                        ssh -i $SSH_KEY -o StrictHostKeyChecking=no ${DEPLOYMENT_USER}@${DEPLOYMENT_SERVER} "mkdir -p ${DEPLOYMENT_PATH_DEV}"

                        echo "Transferring Docker image and compose file..."
                        scp -i $SSH_KEY -o StrictHostKeyChecking=no backend-image-${BUILD_NUMBER}.tar.gz ${DEPLOYMENT_USER}@${DEPLOYMENT_SERVER}:${DEPLOYMENT_PATH_DEV}/
                        scp -i $SSH_KEY -o StrictHostKeyChecking=no deploy/docker-compose.dev.yml ${DEPLOYMENT_USER}@${DEPLOYMENT_SERVER}:${DEPLOYMENT_PATH_DEV}/docker-compose.yml

                        echo "Loading image and deploying dev..."
                        ssh -i $SSH_KEY -o StrictHostKeyChecking=no ${DEPLOYMENT_USER}@${DEPLOYMENT_SERVER} "
                            set -e
                            cd ${DEPLOYMENT_PATH_DEV}
                            gunzip -c backend-image-${BUILD_NUMBER}.tar.gz | docker load
                            docker tag ${PROJECT_NAME}-backend:${BUILD_NUMBER} ${PROJECT_NAME}-backend:latest
                            rm -f backend-image-${BUILD_NUMBER}.tar.gz
                            docker compose down --remove-orphans || true
                            docker compose up -d --force-recreate
                            sleep 5
                            docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
                            curl -sf http://localhost:5002/health && echo ' Dev backend healthy' || echo ' Health check pending...'
                            echo 'Dev deployment completed.'
                        "
                    '''
                }
            }
        }
    }

    post {
        always {
            sh '''
                echo "Cleaning up temporary files..."
                rm -f backend-image-*.tar.gz || true
            '''
            sh '''
                docker system prune -f 2>/dev/null || true
                exit 0
            '''
        }
    }
}
