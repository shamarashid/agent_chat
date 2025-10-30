import { openFileDialogue, noteAttachedFile, openMicInputClient, clickSendButton } from "./agent_chat_voice_transcription_client";

export function initPage () {
    // here you add listeners to dom elements
    let attachFileButton = document.getElementById("attach-btn");
    attachFileButton!.addEventListener("click", () => openFileDialogue());

    let attachFileInput = document.getElementById("file-input");
    attachFileInput!.addEventListener("change", () => noteAttachedFile());
   

    let micInputButton = document.getElementById("mic-btn");
    micInputButton!.addEventListener("click", () => openMicInputClient());
   
    let sendButton = document.getElementById("send-btn");
    sendButton!.addEventListener("click", () => clickSendButton());

    let chatInput = document.getElementById("chat-input");
    chatInput?.addEventListener("keypress", function(event){
        if (event.key === "Enter") {
            event.preventDefault();
            sendButton!.click();
        }
    });
}

// this is the starting point of your app
initPage();