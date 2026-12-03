/*
 * Pipeline de ReclutaFácil (API + PWA).
 * Flujo de ramas: main (subida inicial) → develop --PR--> test --PR--> prod
 *   - test: corre las pruebas y despliega el ambiente de pruebas (rf-test-*)
 *   - prod: corre las pruebas y despliega producción (rf-prod-*)
 * El webhook de GitHub dispara el job al hacer merge de cada PR.
 * Las variables de entorno viven en Jenkins como credentials "Secret file":
 *   reclutafacil-env-test y reclutafacil-env-prod (ver .env.example)
 */
pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '15'))
    }

    environment {
        DOCKER_NETWORK = 'proxy-net'
    }

    stages {
        stage('Ambiente') {
            steps {
                script {
                    // Multibranch usa BRANCH_NAME; un job normal, GIT_BRANCH (origin/test)
                    def branch = env.BRANCH_NAME ?: (env.GIT_BRANCH ?: '').replaceFirst(/^origin\//, '')
                    env.TARGET = branch
                    env.STACK = "rf-${branch}"
                    env.ENV_CRED = "reclutafacil-env-${branch}"
                    echo "Rama: ${branch} → ${branch in ['test', 'prod'] ? 'despliegue ' + env.STACK : 'solo pruebas'}"
                }
            }
        }

        stage('Pruebas de la API') {
            steps {
                // Compila TypeScript y corre vitest dentro de la imagen (etapa "test" del Dockerfile)
                sh 'docker build --target test -t reclutafacil-api:test-${BUILD_NUMBER} ./service'
            }
        }

        stage('Lint y build de la PWA') {
            steps {
                sh 'docker build --target build -t reclutafacil-front:build-${BUILD_NUMBER} ./client'
            }
        }

        stage('Desplegar') {
            when { expression { env.TARGET in ['test', 'prod'] } }
            steps {
                withCredentials([file(credentialsId: env.ENV_CRED, variable: 'ENV_FILE')]) {
                    sh '''
                        docker network inspect $DOCKER_NETWORK >/dev/null 2>&1 || docker network create $DOCKER_NETWORK
                        docker compose -p $STACK --env-file "$ENV_FILE" build
                        docker compose -p $STACK --env-file "$ENV_FILE" up -d --remove-orphans --force-recreate
                    '''
                }
            }
        }

        stage('Verificar') {
            when { expression { env.TARGET in ['test', 'prod'] } }
            steps {
                sh '''
                    for i in $(seq 1 40); do
                        STATUS=$(docker inspect -f '{{.State.Health.Status}}' $STACK-api 2>/dev/null || echo none)
                        echo "API: $STATUS"
                        [ "$STATUS" = "healthy" ] && break
                        sleep 3
                    done
                    [ "$STATUS" = "healthy" ] || { docker logs --tail 80 $STACK-api; exit 1; }
                    [ "$(docker inspect -f '{{.State.Running}}' $STACK-front)" = "true" ] || { docker logs $STACK-front; exit 1; }
                    docker ps --filter "name=$STACK-"
                '''
            }
        }
    }

    post {
        always {
            sh '''
                docker rmi reclutafacil-api:test-${BUILD_NUMBER} reclutafacil-front:build-${BUILD_NUMBER} >/dev/null 2>&1 || true
                docker image prune -f >/dev/null 2>&1 || true
            '''
        }
        success { echo "ReclutaFácil: ${env.TARGET} listo" }
        failure { echo "ReclutaFácil: falló el pipeline de ${env.TARGET}" }
    }
}
