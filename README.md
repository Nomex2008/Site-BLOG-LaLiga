https://nomex2008.github.io/Site-BLOG-LaLiga/ only for view
API is not working in GitHub page if you wont to watch with API you need to 
instal the TUKE VPN -  https://uvt.tuke.sk/sk/instalacia-a-konfiguracia-check-point-vpn-pripojenia-do-pocitacovej-siete-tunet-pre-ios
instal zip file of repository and start index.html in life server 
after that connect to TUKE VPN and to the API server (https://vraa.cloud.tuke.sk/) by
1. ssh root@vra-ubuntu-server-0657.virtual.cloud.tuke.sk
2. password
3. cd /var/www/la-liga-backend
4. node server.js
and after that server is ready

or you can start server for long time by
1. ssh root@vra-ubuntu-server-0657.virtual.cloud.tuke.sk
2. password
3. cd /var/www/la-liga-backend
4. nohup node server.js > server.log 2>&1 &

and if server start by second method you can stop it by 
1. ssh root@vra-ubuntu-server-0657.virtual.cloud.tuke.sk
2. password
3. cd /var/www/la-liga-backend
4. pkill -f "node server.js"

and start the web on http://localhost:5500/#articles (for google log in)
