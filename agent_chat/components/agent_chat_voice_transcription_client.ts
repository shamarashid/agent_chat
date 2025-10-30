import { io, Socket } from 'socket.io-client';
import { v4 as uuidv4 } from "uuid";



let mediaRecorder: MediaRecorder;
let iows: Socket;
let voiceDictationOn: boolean = false;
let dataArr:BlobPart[] = [];
let microphoneClickCount = 0;

const transcriptionWebsocketServerURL = "https://bm-chat-realtime-transcription-78jep.ondigitalocean.app";
const llmChatApiURL = "https://bm-chat-bkend-yl7ds.ondigitalocean.app/chat";
const llmQueryFileApiURL = "https://bm-chat-bkend-yl7ds.ondigitalocean.app/queryfile";

const bmAgenticAppWebsocketServrURL = "ws://localhost:8181/ws"
const agentChatApiEndPoint = "/chat_ui/chat"
const agentQueryFileAPiEndPoint = "/chat_ui/queryfile"

const socket = new WebSocket(bmAgenticAppWebsocketServrURL);

socket.addEventListener("open", () => {
    console.log("WebSocket connection opened.");
});

socket.addEventListener("message", (event) => {
    if (typeof event.data === "string") {
        const response = JSON.parse(event.data);
        console.log("Server response:", response);
        addResponseBubble(response);
    } else {
        console.warn("Received non-text message from server:", event.data);
    }    
});

socket.addEventListener("error", (err) => {
    console.error("WebSocket error:", err);
});

socket.addEventListener("close", () => {
    console.log("WebSocket connection closed.");
});
    

async function postData(url: string, data: object): Promise<any> {
    try {
        const response = await fetch(url, {
            method: 'POST', // Specify the HTTP method as POST
            headers: {
                        'Content-Type': 'application/json', // Indicate the content type of the request body
          // Add any other necessary headers, e.g., Authorization
            },
            body: JSON.stringify(data), // Convert the data object to a JSON string for the request body
        });
  
        if (!response.ok) {
            // Handle HTTP errors (e.g., 404, 500)
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }
  
      // Parse the response body as JSON
        const responseData = await response.json();
        return responseData;
    } catch (error) {
        console.error('Error posting data:', error);
        throw error; // Re-throw the error for further handling
    }
};

async function postDataOverWebsocket(apiEndPoint: string, data: object): Promise<any> {
    const postData = {
        type: "POST",
        endpoint: apiEndPoint,
        body: JSON.stringify(data)
    };
    
    socket.send(JSON.stringify(postData));
};

function formDataToJSON(formData: FormData): Record<string, string> {
    const obj: Record<string, string> = {};
    formData.forEach((value, key) => {
      obj[key] = value.toString();
    });
    return obj;
}

async function submitFormDataOverWebsocket(apiEndPoint: string, formData: FormData){
    postDataOverWebsocket(apiEndPoint, formDataToJSON(formData));
};

async function submitFormData(url: string, formData: FormData) {
    try {
        const response = await fetch(url, {
            method: 'POST',
            body: formData, // FormData automatically sets the correct 'Content-Type' header
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.text(); // Or response.json() if the server returns json
        console.log('Form submission successful:', result);

        return result;
    } catch (error) {
        console.error('Error submitting form:', error);
        return 'Error submitting form: ' + error;
    }
    
};


async function openFileDialogue() {
    document.getElementById("file-input")?.click();
};

function removeParent(button: HTMLButtonElement) {
    const div = button.parentElement;
    div!.remove(); // or div.parentNode.removeChild(div);
};

async function noteAttachedFile() {
    var name = <HTMLInputElement>document.getElementById('file-input'); 

    const attachmentDiv = document.createElement('div');
    attachmentDiv.id ="attachment-div";
    attachmentDiv.className =  "attachment";
    
    const iconDiv = document.createElement('div');
    iconDiv.className = "attachment-icon";
    iconDiv.textContent = '📎';

    // Create the parent div
    const infoDiv = document.createElement('div');
    infoDiv.className = 'attachment-info';

    // Create the file name element
    const nameDiv = document.createElement('div');
    nameDiv.className = 'attachment-name';
    nameDiv.textContent = name!.files!.item(0)!.name; // replace with your actual file name

    // Create the file meta (type and size)
    const metaDiv = document.createElement('div');
    metaDiv.className = 'attachment-meta';
    const sizeInMb =  name!.files!.item(0)!.size / 1024;
    metaDiv.textContent = name!.files!.item(0)!.type + ' · ' + sizeInMb.toFixed(2) + ' MB'; // replace with your actual type and size

    // Append name and meta to the parent info div
    infoDiv.appendChild(nameDiv);
    infoDiv.appendChild(metaDiv);

    attachmentDiv.appendChild(iconDiv);
    attachmentDiv.appendChild(infoDiv);

    const crossButton = document.createElement('button');
    crossButton.id = "close-attachment-btn";
    crossButton.className = "close-btn";
    crossButton.textContent='×';
    crossButton.addEventListener("click", function(this: HTMLButtonElement){ removeParent(this);});

    attachmentDiv.appendChild(crossButton);
    

    document.getElementById('input-wrapper')!.appendChild(attachmentDiv);
};


async function openMicInputClient() {
    if (!microphoneClickCount) {
        
        //ws = io("http://0.0.0.0:8080", {
        iows = io(transcriptionWebsocketServerURL, {
            transports: ['websocket']
            });


        iows.on('transcription_response', (data) => {
            (<HTMLInputElement>document.getElementById("chat-input")!).value += data.text + '\n';
            //iows.emit('transcription_ack', data.uuid);
        });
        iows.on('error_message', err => console.log("Transcription Error " + err));

        iows.on('connect', function() { 
            console.log('Client connected...');
        });    
        iows.on('connect_error', err => console.log("Connect Error " + err));
        iows.on('connect_failed', err => console.log("Connect Failed " + err));
        iows.on('disconnect', function() { 
            console.log('Client disconnected...');
            voiceDictationOn = false;
        });    

    }
    microphoneClickCount +=1;
     

    if (!voiceDictationOn) {
        voiceDictationOn = !voiceDictationOn;

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
        mediaRecorder.ondataavailable = (e) => {   
            console.log("Medua recorder on data available")    
        //     //if (e.data.size > 0 && ws.connected) { // WebSocket.OPEN == 1
            if (e.data.size > 0) {
                dataArr.push(e.data);   
            }
        };
        mediaRecorder.onstop = () => {
            console.log("Medua recorder on stop")    
            const blob = new Blob(dataArr, { type: 'audio/webm' });  // video/webm
            dataArr = [];

            iows.emit("transcribe", blob);
        };
        
        mediaRecorder.start(2500); // send chunks every 2500ms

    }
    else {
        voiceDictationOn = !voiceDictationOn;
        mediaRecorder.stop();
    }

    // iows.disconnect();

};

function makeChatBubble(chatDirection: string, text: string) {
    const now: Date = new Date();
    const currentHour: number =  now.getHours();
    const currentMinute: number = now.getMinutes();
    const currentTimestamp =  `${currentHour}:${currentMinute}`

    const timestampDiv: HTMLDivElement = document.createElement('div');
    timestampDiv.className = "timestamp";
    timestampDiv.textContent = currentTimestamp;

    const newDiv: HTMLDivElement = document.createElement('div');
    newDiv.className = chatDirection;
    newDiv.textContent = text;
    newDiv.appendChild(timestampDiv);

    return newDiv;

}

function addResponseBubble(res: string) {
    const responseDiv = makeChatBubble("bubble outgoing", res);
    document.getElementById("chat-window")?.appendChild(responseDiv);
}

async function clickSendButton() {
    // Add a new text bubble to chat window
    let has_attachment = false;
    let text =  (<HTMLInputElement>document.getElementById("chat-input")!).value.trim() || "";   
    
    
    if (document.getElementById('attachment-div'))
        has_attachment = true;

    if (text=="" && !has_attachment)
        return
   
    if (text) {
        const newDiv = makeChatBubble("bubble incoming", text);
        document.getElementById("chat-window")?.appendChild(newDiv);

        //clean up text input 
        (<HTMLInputElement>document.getElementById("chat-input")!).value =  "";    

    }
    if (has_attachment) {
        const file_name = "📎" + document.getElementsByClassName("attachment-name")[0].textContent;
        const file_type_and_size = document.getElementsByClassName("attachment-meta")[0].textContent;
        const file_info =  file_name + "; " + file_type_and_size;
        
        const newAttachmentDiv = makeChatBubble("bubble incoming", file_info);
        document.getElementById("chat-window")?.appendChild(newAttachmentDiv);

        document.getElementById("close-attachment-btn")?.click();

    } 
    if (text && !has_attachment) {
         //send text to llm model
    
        postData(llmChatApiURL, {"messages": [text], "thread_id": uuidv4()}).then( res => {
            addResponseBubble(res);
        });

        //postDataOverWebsocket(agentChatApiEndPoint, {"messages": [text], "thread_id": uuidv4()});

    } else { //has attachment
        if (text == "")
            text = "What is this file about?"

        const formData = new FormData();
        formData.append('query', text);

        const fileInput = <HTMLInputElement>document.querySelector('input[type="file"]'); 
        const file = fileInput!.files![0]; 

        // append the file directly to a FormData
        formData.append('file', file, file.name);

        submitFormData(llmQueryFileApiURL, formData).then( res => {
            addResponseBubble(res);
        });
        //submitFormDataOverWebsocket(agentQueryFileAPiEndPoint, formData);

    }
};

async function clickVoiceChatButton() {
    const url = "http://localhost:3003"
    window.open(url, '_blank')!.focus();
};

export {openFileDialogue, noteAttachedFile, openMicInputClient, clickSendButton, clickVoiceChatButton};
