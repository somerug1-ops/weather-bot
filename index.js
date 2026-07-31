const { Client, GatewayIntentBits, EmbedBuilder, REST, Routes, SlashCommandBuilder } = require('discord.js');

const BOT_TOKEN = process.env.TOKEN || 'YOUR_BOT_TOKEN_HERE';

const bot = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages
  ]
});

const cityChoices = [
  { name: 'London', value: 'London' },
  { name: 'New York', value: 'New York' },
  { name: 'Tokyo', value: 'Tokyo' },
  { name: 'Paris', value: 'Paris' },
  { name: 'Sydney', value: 'Sydney' },
  { name: 'Berlin', value: 'Berlin' },
  { name: 'Toronto', value: 'Toronto' },
  { name: 'Madrid', value: 'Madrid' },
  { name: 'Rome', value: 'Rome' },
  { name: 'Dubai', value: 'Dubai' },
  { name: 'Singapore', value: 'Singapore' },
  { name: 'Los Angeles', value: 'Los Angeles' },
  { name: 'Chicago', value: 'Chicago' },
  { name: 'Mumbai', value: 'Mumbai' },
  { name: 'Cairo', value: 'Cairo' },
  { name: 'Bangkok', value: 'Bangkok' },
  { name: 'Sao Paulo', value: 'Sao Paulo' },
  { name: 'Istanbul', value: 'Istanbul' },
  { name: 'Seoul', value: 'Seoul' },
  { name: 'Hong Kong', value: 'Hong Kong' }
];

const commands = [
  new SlashCommandBuilder()
    .setName('weather')
    .setDescription('Get current weather for a city')
    .addStringOption(opt =>
      opt.setName('city')
        .setDescription('Select a city')
        .setRequired(true)
        .addChoices(...cityChoices)
    )
];

bot.on('ready', async () => {
  console.log(`Logged in as ${bot.user.tag}`);
  const rest = new REST({ version: '10' }).setToken(BOT_TOKEN);
  try {
    await rest.put(Routes.applicationCommands(bot.user.id), { body: commands.map(c => c.toJSON()) });
    console.log('Slash commands registered.');
  } catch (err) {
    console.error(err);
  }
});

function formatTemp(celsius) {
  const fahr = (celsius * 9 / 5) + 32;
  const c = Math.round(celsius * 10) / 10;
  const f = Math.round(fahr * 10) / 10;
  return `${c}°C (${f}°F)`;
}

function getWeatherCondition(code) {
  if (code === 0) return 'Clear Sky';
  if (code === 1 || code === 2 || code === 3) return 'Partly Cloudy';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 85 && code <= 86) return 'Snow Showers';
  if (code >= 95 && code <= 99) return 'Thunderstorm';
  return 'Overcast';
}

function getEmbedColor(tempC) {
  if (tempC <= 5) return '#3498DB';
  if (tempC <= 18) return '#2ECC71';
  if (tempC <= 27) return '#F1C40F';
  return '#E67E22';
}

async function fetchWeatherData(cityName) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
  const geoRes = await fetch(geoUrl);
  const geoData = await geoRes.json();

  if (!geoData.results || geoData.results.length === 0) {
    return { error: `Could not find weather data for city: ${cityName}` };
  }

  const { latitude, longitude, name, country } = geoData.results[0];
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m`;
  const weatherRes = await fetch(weatherUrl);
  const weatherData = await weatherRes.json();

  return {
    name,
    country,
    current: weatherData.current
  };
}

function createWeatherEmbed(data) {
  const { name, country, current } = data;
  const tempStr = formatTemp(current.temperature_2m);
  const feelsStr = formatTemp(current.apparent_temperature);
  const condition = getWeatherCondition(current.weather_code);
  const isDayText = current.is_day === 1 ? 'Daytime' : 'Nighttime';
  const color = getEmbedColor(current.temperature_2m);

  return new EmbedBuilder()
    .setTitle(`Weather Report: ${name}${country ? `, ${country}` : ''}`)
    .setColor(color)
    .addFields(
      { name: 'Temperature', value: `\`\`\`${tempStr}\`\`\``, inline: true },
      { name: 'Feels Like', value: `\`\`\`${feelsStr}\`\`\``, inline: true },
      { name: 'Condition', value: `\`\`\`${condition}\`\`\``, inline: true },
      { name: 'Humidity', value: `\`\`\`${current.relative_humidity_2m}%\`\`\``, inline: true },
      { name: 'Wind Speed', value: `\`\`\`${current.wind_speed_10m} km/h\`\`\``, inline: true },
      { name: 'Time of Day', value: `\`\`\`${isDayText}\`\`\``, inline: true }
    )
    .setFooter({ text: 'Data provided by Open-Meteo' });
}

bot.on('interactionCreate', async (interaction) => {
  try {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'weather') {
      const city = interaction.options.getString('city');
      const data = await fetchWeatherData(city);

      if (data.error) {
        return interaction.reply({ content: data.error, flags: 64 });
      }

      const embed = createWeatherEmbed(data);
      return interaction.reply({ embeds: [embed] });
    }
  } catch (err) {
    console.error(err);
  }
});

bot.on('messageCreate', async (msg) => {
  if (msg.author.bot) return;

  const content = msg.content.trim();
  if (content === '!weather') {
    const listStr = cityChoices.map(c => c.name).join(', ');
    return msg.channel.send(`Please specify a city or choose from: ${listStr}\nExample: !weather London`);
  }

  if (content.startsWith('!weather ')) {
    const cityName = content.slice(9).trim();
    const data = await fetchWeatherData(cityName);

    if (data.error) {
      return msg.channel.send(data.error);
    }

    const embed = createWeatherEmbed(data);
    return msg.channel.send({ embeds: [embed] });
  }
});

bot.login(BOT_TOKEN);
