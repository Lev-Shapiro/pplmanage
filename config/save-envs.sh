profile=$1

cp config/profiles/$profile/server/.env server/.env
cp config/profiles/$profile/client/.env client/.env