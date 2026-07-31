Weather Discord Bot

Discord bot for checking live weather reports using Open-Meteo API.

Features
- Slash command /weather with a multiple choice list of 20 major world cities
- Prefix command !weather <city>
- Celsius temperatures displayed first with Fahrenheit in brackets
- Dynamic metric fields for Temperature, Feels Like, Condition, Humidity, Wind Speed, and Time of Day

Setup
1. Install dependencies:
npm install

2. Set your bot token environment variable or update TOKEN in index.js:
export TOKEN="your-bot-token"

3. Run the bot:
node index.js
