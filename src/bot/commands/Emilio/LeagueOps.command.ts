import {Client, Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Redis} from "ioredis";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {ILogService} from "../../../services/Log/LogService";
import {Unicode} from "../../../models/db/Enums/Unicode";
import { RequestContextGuard } from "../../guards/RequestContextGuard";

export abstract class LeagueOpsCommand {
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.Redis) redis: Redis;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    private getRedisKey(key: string) {
        return `emilio:${key}`;
    }

    @Command("say")
    @Guard(
        AuthenticationGuard(AuthenticationTier.ADMIN),
        RequestContextGuard
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Speak, boy.",
    })
    @MLECommand()
    async say(command: CommandMessage): Promise<void> {
        const rizAndSov = [
            "190866782926536704",
            "112140878637707264",
            "353194025995730945"
        ];
        if (rizAndSov.includes(command.author.id)) {
            const channel = command.mentions.channels.first();
            if (channel) {
                channel.send(await this.des.getEmbed({
                    includeBranding: false,
                    desc: command.content.replace(`<#${channel.id}>`, "").replace(`${command.prefix}say`, "").trim()
                }))
                    .catch(e => {
                        this.ls.reportException(e, `Error saying words\n\`IN:\` #${channel.name}\n\`ON:\` ${channel.guild.name}`);
                    });
            }
        }
    }

    @Command("report")
    @Guard(
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Mark for future reference.",
    })
    @MLECommand()
    async report(command: CommandMessage): Promise<void> {
        command.react(`${Unicode.CHECKMARK_GREEN}`);
    }

    @Command("adi :number")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:adi", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "brick by boring brick",
    })
    @MLECommand()
    async adi(command: CommandMessage): Promise<void> {
        const key = this.getRedisKey("adi");
        const key2 = this.getRedisKey("adi2");
        let count = Number(await this.redis.get(key));
        await this.redis.get(key2)
            ? await this.redis.set(key, Math.max(--count, 1))
            : await this.redis.set(key, Math.min(++count, 199));
        if (count >= 199) await this.redis.set(key2, +true);
        if (count <= 1) await this.redis.del(key2);
        command.channel.send(Unicode.BRICK.repeat(count));
    }

    @Command("bw")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:bw", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "galaxy brain",
    })
    @MLECommand()
    async bw(command: CommandMessage): Promise<void> {
        const key = this.getRedisKey("bw");
        const bool = Boolean(await this.redis.get(key));
        await this.redis.set(key, bool ? +false : +true);
        bool
            ? command.reply("KISSEWDAKHTKISS")
            : command.reply("Keep it Simple Stupid Except We Don't Actually Know How To Keep It Simple Stupid");
    }

    @Command("kd")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:kd", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "KD",
    })
    @MLECommand()
    async kd(command: CommandMessage): Promise<void> {
        command.reply("_ _");
    }

    @Command("maple")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:maple", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Oh, Canada...",
    })
    @MLECommand()
    async maple(command: CommandMessage): Promise<void> {
        command.reply(":flag_ca: Sorry. :flag_ca:");
    }

    @Command("ondo")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:ondo", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "ondofir",
    })
    @MLECommand()
    async ondo(command: CommandMessage): Promise<void> {
        const responses = [
            "*Does not approve.*",
            "*Probably loves you.*",
            "*Why would you do that?*",
            "*Don't make me rank you out.*",
            "https://cdn.discordapp.com/attachments/532946038080798730/709472004750704711/unknown.png",
            "https://cdn.discordapp.com/attachments/532946038080798730/709472405914910840/unknown.png"
        ];
        command.channel.send(responses[Math.floor(Math.random() * responses.length)]);
    }

    @Command("riz")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:riz", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "@Riz",
    })
    @MLECommand()
    async riz(command: CommandMessage): Promise<void> {
        command.channel.send("neck");
    }

    @Command("zb")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:zb", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "ZeeBeeCool",
    })
    @MLECommand()
    async zb(command: CommandMessage): Promise<void> {
        command.channel.send("https://tinyurl.com/rmblmv8");
    }

    @Command("soviet")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:sov", 5)
    )
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER
    })
    async sov(command: CommandMessage): Promise<void> {
        command.channel.send("***The Crucifixion of Morality***\n\n*The Crucifixion of Morality is an image of 69 horseshoe crabmen and an alpaca. The alpaca is striking a menacing pose. The 69 horseshoe crabmen are burning.* \nhttps://cdn.mlesports.dev/public/The_Crucifixion_of_Morality.png");
    }

    @Command("kunics")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:kunics", 5)
    )
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER
    })
    async kunics(command: CommandMessage): Promise<void> {
        command.channel.send("***P I V O T***\n***I V O T***\n***V O T***\n***O T***\n***T***");
    }

    @Command("haim")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:haim", 5)
    )
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER
    })
    async haim(command:CommandMessage):Promise<void>{
        command.channel.send("https://cdn.discordapp.com/attachments/670665177863028750/940985245786837022/ezgif.com-gif-maker_1.gif");
    }

    @Command("rexton")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:rexton", 5)
    )
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER
    })
    async rexton(command:CommandMessage):Promise<void>{
        command.channel.send("https://media.discordapp.net/attachments/832819833611223081/996629449242058852/image_15_1.png");
    }

    @Command("hoos")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:hoos", 5)
    )
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER
    })
    async hoos(command:CommandMessage):Promise<void>{
        const factList = ["The Sun is more than 300,000  times larger than the size of the Earth, which means 1 million Earths could fit inside the sun",
            "Space is absolutely silent as there’s no atmosphere for sound to travel through!",
            "It isn’t possible to walk on planets like Jupiter, Neptune, Saturn, or Uranus as they don’t have a solid surface! They’re mostly made up of different gases.",
            "The moon doesn’t emit any light of its own. The light from the sun’s rays bounce off of the moon and reach the Earth in a matter of 1.25 seconds. This is how we get moonlight.",
            "No life form can survive if they were to enter a black hole, like the one at the centre of our galaxy, the Milky Way. Even light can’t survive in a black hole.",
            "The reason the ocean has waves and has tides that switch from high to low is that the gravitational pull from the moon and the sun keep changing.",
            "Adi is pretty cool, and because of this you should ping Maple telling him how cool Adi is.",
            "Mount Everest is the highest mountain on Earth, but the highest mountain known to man is actually present on an asteroid called Vesta and is 22km in height: thrice as big as Everest",
            "There are more stars in the universe than there are grains of sand on Earth",
            "Once you eat your food, it takes your body around 12 hours to fully digest it.",
            "Your brain contains around 100 billion nerve cells!",
            "Your heart beats around 100,000 times a day.",
            "Your mouth produces about 1 litre of saliva per day.",
            "Human teeth are just as strong as shark teeth!",
            "According to scientists, the human nose can detect and recognize three trillion different scents!",
            "A fully grown adult has 206 bones in their body, whereas a newborn baby has 300 bones. Some of these bones fuse together as the baby grows.",
            "If spread out, the total surface area of adult lungs can be up to 75 square meters. This is the size of half a tennis court!",
            "If all the blood vessels in an adult’s body are laid out end to end, they will cover and circle the Earth’s equator four times!",
            "If all the DNA in the human body is uncoiled and put together, it would be about twice the diameter of our whole solar system.",
            "You won’t be able to taste food if it weren’t for saliva, because our taste buds can only detect the taste of food once it’s dissolved in a liquid!",
            "It takes a photon up to 40,000 years to travel from the core of the sun to its surface, but only 8 minutes to travel the rest of the way to Earth",
            "At over 2,000 kilometers long, The Great Barrier Reef is the largest living structure on Earth",
            "There are 8 times as many atoms in a teaspoonful of water as there are teaspoonfuls of water in the Atlantic ocean",
            "In an entire lifetime, the average person walks the equivalent of five times around the world",
            "There are actually over two dozen states of matter (that we know of)",
            "Killer whales are actually dolphins",
            "Grasshoppers have ears in their bellies",
            "You can’t taste food without saliva",
            "When Helium is cooled to almost absolute zero (-460°F or -273°C, the lowest temperature possible), it becomes a liquid with surprising properties: it flows against gravity and will start running up and over the lip of a glass container!",
            "If Betelgeuse exploded, transitioning from the red supergiant stage to supernova, it would light our sky continuously for two months. It could happen anytime — within a couple of thousand years,tomorrow or even now",
            "Octopuses have three hearts, nine brains, and blue blood",
            "An individual blood cell takes about 60 seconds to make a complete circuit of the body",
            "Hot water freezes faster than cold water",
            "About 1% of our genes come from plants, fungi, and other germs",
            "A human’s ears and nose never stop growing.",
            "There are more bacteria in a human mouth than there are people in the world.",
            "If a human being’s DNA were uncoiled, it would stretch 10 billion miles, from Earth to Pluto and back.",
            "It would take a someone typing 60 words per minute, eight hours a day, around 50 years to type the human genome.",
            "The body can detect taste in .0015 seconds, which is faster than the blink of an eye.",
            "Taste buds are not visible to the naked eye; the little bumps that can be seen on the tongue are actually papillae, on top of which rest the taste buds.",
            "The word “organ” comes from an old Greek word, organon, which means “tool” or “instrument.”",
            "An adult’s skin weighs between 8 and 11 pounds (3.6 to 5 kg). It’s surface area is about 18-22 square feet (1.7 to 2 sq. m), which is the size of the floor in a one-person tent.",
            "Humans spend about five years of their lives eating",
            "“Coprastasophobia” is the fear of constipation.",
            "In an adult human, blood circulates about 12,000 miles (19,000 km) a day. This is like traveling from east to west across the widest part of the Pacific Ocean.",
            "A person takes about 23,040 breaths a day, or about 672,768,000 breaths in a lifetime",
            "Rubatosis is the unsettling awareness of your own heartbeat.",
            "Like Wolverine, the liver is the only organ that can completely regenerate. As little as 25% of the original liver mass can regenerate back to its full size.",
            "Science has many uses for donated bodies.",
            "Marie Curie is the only person to win the Nobel Prize in two different sciences.",
            "Banana peels have almost no friction.",
            "More than half of your body is bacteria.",
            "The human eye has a 576-megapixel resolution.",
            "Laika was the first animal in space.",
            "2 is the only even prime number.",
            "Feldspar is the most common mineral on Earth.",
            "Hot water freezes more quickly than cold water.",
            "It takes 6 minutes for brain cells to react to alcohol.",
            "Most dinosaurs are known from just a single tooth or bone.",
            "Nuclear power plants are safer work environments compared to offices.",
            "Helium changes our voice because of its density.",
            "Tooth enamel is stronger than bones.",
            "The father of electricity lived his childhood in poverty.",
            "Humans haven’t stop evolving.",
            "Scientists weigh planets through their gravitational pull.",
            "People used to believe the Earth was the center of the universe.",
            "50% of museum items are mislabeled.",
            "Fast food restaurant ice is often dirtier than toilet water.",
            "Swimmers sweat underwater.",
            "It is scientifically possible to die from drinking too much water.",
            "Pure hydrogen can kill you.",
            "One of the greatest paleontologists did not go to school.",
            "The ocean contains 20 million pounds of gold.",
            "A 5th-grader accidentally created a new molecule in 2012.",
            "Female animals can sometimes reject sperm.",
            "Global warming is affecting gravity.",
            "We’re living in a time with the most carbon dioxide ever recorded in the atmosphere.",
            "You can use your fingers to get the times table of 9.",
            "Tuna has the highest protein content for fish.",
            "Tungsten is the hardest metal.",
            "Explosives funded the Nobel Prize.",
            "The biggest tsunami reached over 1000 feet.",
            "The strongest virus had an 80% mortality rate.",
            "Tomatoes have more genes than humans.",
            "Friends share more DNA than strangers.",
            "The average person has 5 liters of blood.",
            "It’s scientifically possible to start a fire using flatulence.",
            "The scientist behind modern ballistics survived five fatal sword blows.",
            "87% of scientists believe that climate change is mostly caused by human activity.",
            "Gasoline can contain between 150 and 1,000 different chemical compounds.",
            "Oxygen isn’t colorless.",
            "The scientific term for brain freeze can make your head hurt, too.",
            "The most complete memorization of Pi lasted 70,000 decimal places.",
            "The biggest robot in the world weighs 11 tons.",
            "If you get exposed to radiation, you need to get naked.",
            "Scientists found the 8th continent.",
            "The human body is made up of 206 bones.",
            "Diamonds are the hardest natural substance.",
            "You can charge phones with pee.",
            "The only letter that doesn’t appear on the periodic table is J.",
            "An ice cube takes up about 9% more volume than the water used to make it.",
            "Galileo Galilei created the scientific method.",
            "The Pacific Ocean is the biggest body of water in the world.",
            "The Earth has a mass of 5.97 x 10^24 kg.",
            "The Kilauea Volcano is the most active volcano.",
            "Scientists successfully altered a human gene for the first time in 2017.",
            "Scientists created a synthetic uterus for lamb.",
            "Thomas Edison electrocuted an elephant to death to prove a point.",
            "Johann Conrad Dippel created Dippel’s oil and claimed it was elixir.",
            "Isaac Newton believes the world will end after 2060.",
            "Leucippus was the first scientist who proposed atoms.",
            "The density of ice is 10% lower than that of water.",
            "Stomach acid can dissolve razor blades.",
            "Many scientists believed the world was flat until the 17th century.",
            "Athanasius Kircher was a scientist who believed in mythological beasts.", "The Office of Alien Property Custodian confiscated Nikola Tesla’s inventions when he died.",
            "Stephen Hawking never won a Nobel Prize.",
            "A rubber tire is made up of only one molecule.",
            "The sun doesn’t change color during sunset.",
            "Sound creates heat.",
            "Time goes faster at the top of the building than at the bottom.",
            "Gyroscopic effect keeps a bike balanced.",
            "You can’t sink in the Dead Sea.",
            "Inertia keeps you from falling out of a rollercoaster.",
            "Sound is visible.",
            "The entire human race can fit inside a sugar cube.",
            "Touch phones don’t detect certain materials because of electrical charge.",
            "Thales was the first physicist.",
            "Silk is the strongest natural material.",
            "Gelatin doesn’t break if you tap it because of surface tension.",
            "Not all diamonds are colorless.",
            "Thomas Edison didn’t invent the lightbulb."];
        await command.channel.send(factList[Math.floor(Math.random()*factList.length)]);
    }

    @Command("nim")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:nim", 5)
    )
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER
    })
    async nim(command:CommandMessage):Promise<void>{
        command.channel.send("<@160614094997553152> is great.");
    }
}
