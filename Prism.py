import os
import yaml
import tweepy
from dotenv import load_dotenv

def load_config():
    with open("PRISM/config.yaml", "r") as file:
        return yaml.safe_load(file)

def load_env_vars():
    load_dotenv()
    return {
        "twitter_api_key": os.getenv("TWITTER_API_KEY"),
        "twitter_api_secret_key": os.getenv("TWITTER_API_SECRET_KEY"),
        "twitter_access_token": os.getenv("TWITTER_ACCESS_TOKEN"),
        "twitter_access_token_secret": os.getenv("TWITTER_ACCESS_TOKEN_SECRET"),
    }

def upload_to_twitter(video_path, title, description):
    env_vars = load_env_vars()

    auth = tweepy.OAuthHandler(env_vars["twitter_api_key"], env_vars["twitter_api_secret_key"])
    auth.set_access_token(env_vars["twitter_access_token"], env_vars["twitter_access_token_secret"])
    api = tweepy.API(auth)

    media = api.media_upload(video_path)
    tweet = f"{title}\n\n{description}"
    api.update_status(status=tweet, media_ids=[media.media_id])

    return f"https://twitter.com/user/status/{media.media_id}"

def get_video_file():
    for ext in ['mp4', 'mov']:
        video_file = [f for f in os.listdir() if f.endswith(ext)]
        if video_file:
            return video_file[0]
    return None

def update_readme(service, link):
    with open("README.md", "r") as file:
        lines = file.readlines()

    with open("README.md", "w") as file:
        for line in lines:
            file.write(line)
            if line.startswith("## Mirrors:"):
                file.write(f"- [{service}]({link})\n")

def main():
    config = load_config()
    video_file = get_video_file()
    if not video_file:
        print("No video file found.")
        return
    
    readme_path = "README.md"
    title, description = "", ""
    with open(readme_path, "r") as file:
        lines = file.readlines()
        for line in lines:
            if line.startswith("## Title:"):
                title = line.split("## Title:")[1].strip()
            if line.startswith("## Description:"):
                description = line.split("## Description:")[1].strip()

    for service in config['services']:
        if service['name'] == 'twitter':
            link = upload_to_twitter(video_file, title, description)
            update_readme("Twitter", link)

if __name__ == "__main__":
    main()