var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../home/sandbox/node_modules/howler/dist/howler.js
var require_howler = __commonJS({
  "../home/sandbox/node_modules/howler/dist/howler.js"(exports) {
    (function() {
      "use strict";
      var HowlerGlobal2 = function() {
        this.init();
      };
      HowlerGlobal2.prototype = {
        /**
         * Initialize the global Howler object.
         * @return {Howler}
         */
        init: function() {
          var self = this || Howler3;
          self._counter = 1e3;
          self._html5AudioPool = [];
          self.html5PoolSize = 10;
          self._codecs = {};
          self._howls = [];
          self._muted = false;
          self._volume = 1;
          self._canPlayEvent = "canplaythrough";
          self._navigator = typeof window !== "undefined" && window.navigator ? window.navigator : null;
          self.masterGain = null;
          self.noAudio = false;
          self.usingWebAudio = true;
          self.autoSuspend = true;
          self.ctx = null;
          self.autoUnlock = true;
          self._setup();
          return self;
        },
        /**
         * Get/set the global volume for all sounds.
         * @param  {Float} vol Volume from 0.0 to 1.0.
         * @return {Howler/Float}     Returns self or current volume.
         */
        volume: function(vol) {
          var self = this || Howler3;
          vol = parseFloat(vol);
          if (!self.ctx) {
            setupAudioContext();
          }
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            self._volume = vol;
            if (self._muted) {
              return self;
            }
            if (self.usingWebAudio) {
              self.masterGain.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node) {
                    sound._node.volume = sound._volume * vol;
                  }
                }
              }
            }
            return self;
          }
          return self._volume;
        },
        /**
         * Handle muting and unmuting globally.
         * @param  {Boolean} muted Is muted or not.
         */
        mute: function(muted) {
          var self = this || Howler3;
          if (!self.ctx) {
            setupAudioContext();
          }
          self._muted = muted;
          if (self.usingWebAudio) {
            self.masterGain.gain.setValueAtTime(muted ? 0 : self._volume, Howler3.ctx.currentTime);
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (!self._howls[i]._webAudio) {
              var ids = self._howls[i]._getSoundIds();
              for (var j = 0; j < ids.length; j++) {
                var sound = self._howls[i]._soundById(ids[j]);
                if (sound && sound._node) {
                  sound._node.muted = muted ? true : sound._muted;
                }
              }
            }
          }
          return self;
        },
        /**
         * Handle stopping all sounds globally.
         */
        stop: function() {
          var self = this || Howler3;
          for (var i = 0; i < self._howls.length; i++) {
            self._howls[i].stop();
          }
          return self;
        },
        /**
         * Unload and destroy all currently loaded Howl objects.
         * @return {Howler}
         */
        unload: function() {
          var self = this || Howler3;
          for (var i = self._howls.length - 1; i >= 0; i--) {
            self._howls[i].unload();
          }
          if (self.usingWebAudio && self.ctx && typeof self.ctx.close !== "undefined") {
            self.ctx.close();
            self.ctx = null;
            setupAudioContext();
          }
          return self;
        },
        /**
         * Check for codec support of specific extension.
         * @param  {String} ext Audio file extention.
         * @return {Boolean}
         */
        codecs: function(ext) {
          return (this || Howler3)._codecs[ext.replace(/^x-/, "")];
        },
        /**
         * Setup various state values for global tracking.
         * @return {Howler}
         */
        _setup: function() {
          var self = this || Howler3;
          self.state = self.ctx ? self.ctx.state || "suspended" : "suspended";
          self._autoSuspend();
          if (!self.usingWebAudio) {
            if (typeof Audio !== "undefined") {
              try {
                var test = new Audio();
                if (typeof test.oncanplaythrough === "undefined") {
                  self._canPlayEvent = "canplay";
                }
              } catch (e) {
                self.noAudio = true;
              }
            } else {
              self.noAudio = true;
            }
          }
          try {
            var test = new Audio();
            if (test.muted) {
              self.noAudio = true;
            }
          } catch (e) {
          }
          if (!self.noAudio) {
            self._setupCodecs();
          }
          return self;
        },
        /**
         * Check for browser support for various codecs and cache the results.
         * @return {Howler}
         */
        _setupCodecs: function() {
          var self = this || Howler3;
          var audioTest = null;
          try {
            audioTest = typeof Audio !== "undefined" ? new Audio() : null;
          } catch (err) {
            return self;
          }
          if (!audioTest || typeof audioTest.canPlayType !== "function") {
            return self;
          }
          var mpegTest = audioTest.canPlayType("audio/mpeg;").replace(/^no$/, "");
          var ua = self._navigator ? self._navigator.userAgent : "";
          var checkOpera = ua.match(/OPR\/(\d+)/g);
          var isOldOpera = checkOpera && parseInt(checkOpera[0].split("/")[1], 10) < 33;
          var checkSafari = ua.indexOf("Safari") !== -1 && ua.indexOf("Chrome") === -1;
          var safariVersion = ua.match(/Version\/(.*?) /);
          var isOldSafari = checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15;
          self._codecs = {
            mp3: !!(!isOldOpera && (mpegTest || audioTest.canPlayType("audio/mp3;").replace(/^no$/, ""))),
            mpeg: !!mpegTest,
            opus: !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, ""),
            ogg: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            oga: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            wav: !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType("audio/wav")).replace(/^no$/, ""),
            aac: !!audioTest.canPlayType("audio/aac;").replace(/^no$/, ""),
            caf: !!audioTest.canPlayType("audio/x-caf;").replace(/^no$/, ""),
            m4a: !!(audioTest.canPlayType("audio/x-m4a;") || audioTest.canPlayType("audio/m4a;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            m4b: !!(audioTest.canPlayType("audio/x-m4b;") || audioTest.canPlayType("audio/m4b;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            mp4: !!(audioTest.canPlayType("audio/x-mp4;") || audioTest.canPlayType("audio/mp4;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            weba: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            webm: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            dolby: !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, ""),
            flac: !!(audioTest.canPlayType("audio/x-flac;") || audioTest.canPlayType("audio/flac;")).replace(/^no$/, "")
          };
          return self;
        },
        /**
         * Some browsers/devices will only allow audio to be played after a user interaction.
         * Attempt to automatically unlock audio on the first user interaction.
         * Concept from: http://paulbakaus.com/tutorials/html5/web-audio-on-ios/
         * @return {Howler}
         */
        _unlockAudio: function() {
          var self = this || Howler3;
          if (self._audioUnlocked || !self.ctx) {
            return;
          }
          self._audioUnlocked = false;
          self.autoUnlock = false;
          if (!self._mobileUnloaded && self.ctx.sampleRate !== 44100) {
            self._mobileUnloaded = true;
            self.unload();
          }
          self._scratchBuffer = self.ctx.createBuffer(1, 1, 22050);
          var unlock = function(e) {
            while (self._html5AudioPool.length < self.html5PoolSize) {
              try {
                var audioNode = new Audio();
                audioNode._unlocked = true;
                self._releaseHtml5Audio(audioNode);
              } catch (e2) {
                self.noAudio = true;
                break;
              }
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node && !sound._node._unlocked) {
                    sound._node._unlocked = true;
                    sound._node.load();
                  }
                }
              }
            }
            self._autoResume();
            var source = self.ctx.createBufferSource();
            source.buffer = self._scratchBuffer;
            source.connect(self.ctx.destination);
            if (typeof source.start === "undefined") {
              source.noteOn(0);
            } else {
              source.start(0);
            }
            if (typeof self.ctx.resume === "function") {
              self.ctx.resume();
            }
            source.onended = function() {
              source.disconnect(0);
              self._audioUnlocked = true;
              document.removeEventListener("touchstart", unlock, true);
              document.removeEventListener("touchend", unlock, true);
              document.removeEventListener("click", unlock, true);
              document.removeEventListener("keydown", unlock, true);
              for (var i2 = 0; i2 < self._howls.length; i2++) {
                self._howls[i2]._emit("unlock");
              }
            };
          };
          document.addEventListener("touchstart", unlock, true);
          document.addEventListener("touchend", unlock, true);
          document.addEventListener("click", unlock, true);
          document.addEventListener("keydown", unlock, true);
          return self;
        },
        /**
         * Get an unlocked HTML5 Audio object from the pool. If none are left,
         * return a new Audio object and throw a warning.
         * @return {Audio} HTML5 Audio object.
         */
        _obtainHtml5Audio: function() {
          var self = this || Howler3;
          if (self._html5AudioPool.length) {
            return self._html5AudioPool.pop();
          }
          var testPlay = new Audio().play();
          if (testPlay && typeof Promise !== "undefined" && (testPlay instanceof Promise || typeof testPlay.then === "function")) {
            testPlay.catch(function() {
              console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.");
            });
          }
          return new Audio();
        },
        /**
         * Return an activated HTML5 Audio object to the pool.
         * @return {Howler}
         */
        _releaseHtml5Audio: function(audio) {
          var self = this || Howler3;
          if (audio._unlocked) {
            self._html5AudioPool.push(audio);
          }
          return self;
        },
        /**
         * Automatically suspend the Web Audio AudioContext after no sound has played for 30 seconds.
         * This saves processing/energy and fixes various browser-specific bugs with audio getting stuck.
         * @return {Howler}
         */
        _autoSuspend: function() {
          var self = this;
          if (!self.autoSuspend || !self.ctx || typeof self.ctx.suspend === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (self._howls[i]._webAudio) {
              for (var j = 0; j < self._howls[i]._sounds.length; j++) {
                if (!self._howls[i]._sounds[j]._paused) {
                  return self;
                }
              }
            }
          }
          if (self._suspendTimer) {
            clearTimeout(self._suspendTimer);
          }
          self._suspendTimer = setTimeout(function() {
            if (!self.autoSuspend) {
              return;
            }
            self._suspendTimer = null;
            self.state = "suspending";
            var handleSuspension = function() {
              self.state = "suspended";
              if (self._resumeAfterSuspend) {
                delete self._resumeAfterSuspend;
                self._autoResume();
              }
            };
            self.ctx.suspend().then(handleSuspension, handleSuspension);
          }, 3e4);
          return self;
        },
        /**
         * Automatically resume the Web Audio AudioContext when a new sound is played.
         * @return {Howler}
         */
        _autoResume: function() {
          var self = this;
          if (!self.ctx || typeof self.ctx.resume === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          if (self.state === "running" && self.ctx.state !== "interrupted" && self._suspendTimer) {
            clearTimeout(self._suspendTimer);
            self._suspendTimer = null;
          } else if (self.state === "suspended" || self.state === "running" && self.ctx.state === "interrupted") {
            self.ctx.resume().then(function() {
              self.state = "running";
              for (var i = 0; i < self._howls.length; i++) {
                self._howls[i]._emit("resume");
              }
            });
            if (self._suspendTimer) {
              clearTimeout(self._suspendTimer);
              self._suspendTimer = null;
            }
          } else if (self.state === "suspending") {
            self._resumeAfterSuspend = true;
          }
          return self;
        }
      };
      var Howler3 = new HowlerGlobal2();
      var Howl3 = function(o) {
        var self = this;
        if (!o.src || o.src.length === 0) {
          console.error("An array of source files must be passed with any new Howl.");
          return;
        }
        self.init(o);
      };
      Howl3.prototype = {
        /**
         * Initialize a new Howl group object.
         * @param  {Object} o Passed in properties for this group.
         * @return {Howl}
         */
        init: function(o) {
          var self = this;
          if (!Howler3.ctx) {
            setupAudioContext();
          }
          self._autoplay = o.autoplay || false;
          self._format = typeof o.format !== "string" ? o.format : [o.format];
          self._html5 = o.html5 || false;
          self._muted = o.mute || false;
          self._loop = o.loop || false;
          self._pool = o.pool || 5;
          self._preload = typeof o.preload === "boolean" || o.preload === "metadata" ? o.preload : true;
          self._rate = o.rate || 1;
          self._sprite = o.sprite || {};
          self._src = typeof o.src !== "string" ? o.src : [o.src];
          self._volume = o.volume !== void 0 ? o.volume : 1;
          self._xhr = {
            method: o.xhr && o.xhr.method ? o.xhr.method : "GET",
            headers: o.xhr && o.xhr.headers ? o.xhr.headers : null,
            withCredentials: o.xhr && o.xhr.withCredentials ? o.xhr.withCredentials : false
          };
          self._duration = 0;
          self._state = "unloaded";
          self._sounds = [];
          self._endTimers = {};
          self._queue = [];
          self._playLock = false;
          self._onend = o.onend ? [{ fn: o.onend }] : [];
          self._onfade = o.onfade ? [{ fn: o.onfade }] : [];
          self._onload = o.onload ? [{ fn: o.onload }] : [];
          self._onloaderror = o.onloaderror ? [{ fn: o.onloaderror }] : [];
          self._onplayerror = o.onplayerror ? [{ fn: o.onplayerror }] : [];
          self._onpause = o.onpause ? [{ fn: o.onpause }] : [];
          self._onplay = o.onplay ? [{ fn: o.onplay }] : [];
          self._onstop = o.onstop ? [{ fn: o.onstop }] : [];
          self._onmute = o.onmute ? [{ fn: o.onmute }] : [];
          self._onvolume = o.onvolume ? [{ fn: o.onvolume }] : [];
          self._onrate = o.onrate ? [{ fn: o.onrate }] : [];
          self._onseek = o.onseek ? [{ fn: o.onseek }] : [];
          self._onunlock = o.onunlock ? [{ fn: o.onunlock }] : [];
          self._onresume = [];
          self._webAudio = Howler3.usingWebAudio && !self._html5;
          if (typeof Howler3.ctx !== "undefined" && Howler3.ctx && Howler3.autoUnlock) {
            Howler3._unlockAudio();
          }
          Howler3._howls.push(self);
          if (self._autoplay) {
            self._queue.push({
              event: "play",
              action: function() {
                self.play();
              }
            });
          }
          if (self._preload && self._preload !== "none") {
            self.load();
          }
          return self;
        },
        /**
         * Load the audio file.
         * @return {Howler}
         */
        load: function() {
          var self = this;
          var url = null;
          if (Howler3.noAudio) {
            self._emit("loaderror", null, "No audio support.");
            return;
          }
          if (typeof self._src === "string") {
            self._src = [self._src];
          }
          for (var i = 0; i < self._src.length; i++) {
            var ext, str;
            if (self._format && self._format[i]) {
              ext = self._format[i];
            } else {
              str = self._src[i];
              if (typeof str !== "string") {
                self._emit("loaderror", null, "Non-string found in selected audio sources - ignoring.");
                continue;
              }
              ext = /^data:audio\/([^;,]+);/i.exec(str);
              if (!ext) {
                ext = /\.([^.]+)$/.exec(str.split("?", 1)[0]);
              }
              if (ext) {
                ext = ext[1].toLowerCase();
              }
            }
            if (!ext) {
              console.warn('No file extension was found. Consider using the "format" property or specify an extension.');
            }
            if (ext && Howler3.codecs(ext)) {
              url = self._src[i];
              break;
            }
          }
          if (!url) {
            self._emit("loaderror", null, "No codec support for selected audio sources.");
            return;
          }
          self._src = url;
          self._state = "loading";
          if (window.location.protocol === "https:" && url.slice(0, 5) === "http:") {
            self._html5 = true;
            self._webAudio = false;
          }
          new Sound2(self);
          if (self._webAudio) {
            loadBuffer(self);
          }
          return self;
        },
        /**
         * Play a sound or resume previous playback.
         * @param  {String/Number} sprite   Sprite name for sprite playback or sound id to continue previous.
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Number}          Sound ID.
         */
        play: function(sprite, internal) {
          var self = this;
          var id = null;
          if (typeof sprite === "number") {
            id = sprite;
            sprite = null;
          } else if (typeof sprite === "string" && self._state === "loaded" && !self._sprite[sprite]) {
            return null;
          } else if (typeof sprite === "undefined") {
            sprite = "__default";
            if (!self._playLock) {
              var num = 0;
              for (var i = 0; i < self._sounds.length; i++) {
                if (self._sounds[i]._paused && !self._sounds[i]._ended) {
                  num++;
                  id = self._sounds[i]._id;
                }
              }
              if (num === 1) {
                sprite = null;
              } else {
                id = null;
              }
            }
          }
          var sound = id ? self._soundById(id) : self._inactiveSound();
          if (!sound) {
            return null;
          }
          if (id && !sprite) {
            sprite = sound._sprite || "__default";
          }
          if (self._state !== "loaded") {
            sound._sprite = sprite;
            sound._ended = false;
            var soundId = sound._id;
            self._queue.push({
              event: "play",
              action: function() {
                self.play(soundId);
              }
            });
            return soundId;
          }
          if (id && !sound._paused) {
            if (!internal) {
              self._loadQueue("play");
            }
            return sound._id;
          }
          if (self._webAudio) {
            Howler3._autoResume();
          }
          var seek = Math.max(0, sound._seek > 0 ? sound._seek : self._sprite[sprite][0] / 1e3);
          var duration = Math.max(0, (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3 - seek);
          var timeout = duration * 1e3 / Math.abs(sound._rate);
          var start = self._sprite[sprite][0] / 1e3;
          var stop = (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3;
          sound._sprite = sprite;
          sound._ended = false;
          var setParams = function() {
            sound._paused = false;
            sound._seek = seek;
            sound._start = start;
            sound._stop = stop;
            sound._loop = !!(sound._loop || self._sprite[sprite][2]);
          };
          if (seek >= stop) {
            self._ended(sound);
            return;
          }
          var node = sound._node;
          if (self._webAudio) {
            var playWebAudio = function() {
              self._playLock = false;
              setParams();
              self._refreshBuffer(sound);
              var vol = sound._muted || self._muted ? 0 : sound._volume;
              node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
              sound._playStart = Howler3.ctx.currentTime;
              if (typeof node.bufferSource.start === "undefined") {
                sound._loop ? node.bufferSource.noteGrainOn(0, seek, 86400) : node.bufferSource.noteGrainOn(0, seek, duration);
              } else {
                sound._loop ? node.bufferSource.start(0, seek, 86400) : node.bufferSource.start(0, seek, duration);
              }
              if (timeout !== Infinity) {
                self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
              }
              if (!internal) {
                setTimeout(function() {
                  self._emit("play", sound._id);
                  self._loadQueue();
                }, 0);
              }
            };
            if (Howler3.state === "running" && Howler3.ctx.state !== "interrupted") {
              playWebAudio();
            } else {
              self._playLock = true;
              self.once("resume", playWebAudio);
              self._clearTimer(sound._id);
            }
          } else {
            var playHtml5 = function() {
              node.currentTime = seek;
              node.muted = sound._muted || self._muted || Howler3._muted || node.muted;
              node.volume = sound._volume * Howler3.volume();
              node.playbackRate = sound._rate;
              try {
                var play = node.play();
                if (play && typeof Promise !== "undefined" && (play instanceof Promise || typeof play.then === "function")) {
                  self._playLock = true;
                  setParams();
                  play.then(function() {
                    self._playLock = false;
                    node._unlocked = true;
                    if (!internal) {
                      self._emit("play", sound._id);
                    } else {
                      self._loadQueue();
                    }
                  }).catch(function() {
                    self._playLock = false;
                    self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                    sound._ended = true;
                    sound._paused = true;
                  });
                } else if (!internal) {
                  self._playLock = false;
                  setParams();
                  self._emit("play", sound._id);
                }
                node.playbackRate = sound._rate;
                if (node.paused) {
                  self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                  return;
                }
                if (sprite !== "__default" || sound._loop) {
                  self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                } else {
                  self._endTimers[sound._id] = function() {
                    self._ended(sound);
                    node.removeEventListener("ended", self._endTimers[sound._id], false);
                  };
                  node.addEventListener("ended", self._endTimers[sound._id], false);
                }
              } catch (err) {
                self._emit("playerror", sound._id, err);
              }
            };
            if (node.src === "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA") {
              node.src = self._src;
              node.load();
            }
            var loadedNoReadyState = window && window.ejecta || !node.readyState && Howler3._navigator.isCocoonJS;
            if (node.readyState >= 3 || loadedNoReadyState) {
              playHtml5();
            } else {
              self._playLock = true;
              self._state = "loading";
              var listener = function() {
                self._state = "loaded";
                playHtml5();
                node.removeEventListener(Howler3._canPlayEvent, listener, false);
              };
              node.addEventListener(Howler3._canPlayEvent, listener, false);
              self._clearTimer(sound._id);
            }
          }
          return sound._id;
        },
        /**
         * Pause playback and save current position.
         * @param  {Number} id The sound ID (empty to pause all in group).
         * @return {Howl}
         */
        pause: function(id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "pause",
              action: function() {
                self.pause(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound && !sound._paused) {
              sound._seek = self.seek(ids[i]);
              sound._rateSeek = 0;
              sound._paused = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (!sound._node.bufferSource) {
                    continue;
                  }
                  if (typeof sound._node.bufferSource.stop === "undefined") {
                    sound._node.bufferSource.noteOff(0);
                  } else {
                    sound._node.bufferSource.stop(0);
                  }
                  self._cleanBuffer(sound._node);
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.pause();
                }
              }
            }
            if (!arguments[1]) {
              self._emit("pause", sound ? sound._id : null);
            }
          }
          return self;
        },
        /**
         * Stop playback and reset to start.
         * @param  {Number} id The sound ID (empty to stop all in group).
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Howl}
         */
        stop: function(id, internal) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "stop",
              action: function() {
                self.stop(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              sound._paused = true;
              sound._ended = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (sound._node.bufferSource) {
                    if (typeof sound._node.bufferSource.stop === "undefined") {
                      sound._node.bufferSource.noteOff(0);
                    } else {
                      sound._node.bufferSource.stop(0);
                    }
                    self._cleanBuffer(sound._node);
                  }
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.currentTime = sound._start || 0;
                  sound._node.pause();
                  if (sound._node.duration === Infinity) {
                    self._clearSound(sound._node);
                  }
                }
              }
              if (!internal) {
                self._emit("stop", sound._id);
              }
            }
          }
          return self;
        },
        /**
         * Mute/unmute a single sound or all sounds in this Howl group.
         * @param  {Boolean} muted Set to true to mute and false to unmute.
         * @param  {Number} id    The sound ID to update (omit to mute/unmute all).
         * @return {Howl}
         */
        mute: function(muted, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "mute",
              action: function() {
                self.mute(muted, id);
              }
            });
            return self;
          }
          if (typeof id === "undefined") {
            if (typeof muted === "boolean") {
              self._muted = muted;
            } else {
              return self._muted;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._muted = muted;
              if (sound._interval) {
                self._stopFade(sound._id);
              }
              if (self._webAudio && sound._node) {
                sound._node.gain.setValueAtTime(muted ? 0 : sound._volume, Howler3.ctx.currentTime);
              } else if (sound._node) {
                sound._node.muted = Howler3._muted ? true : muted;
              }
              self._emit("mute", sound._id);
            }
          }
          return self;
        },
        /**
         * Get/set the volume of this sound or of the Howl group. This method can optionally take 0, 1 or 2 arguments.
         *   volume() -> Returns the group's volume value.
         *   volume(id) -> Returns the sound id's current volume.
         *   volume(vol) -> Sets the volume of all sounds in this Howl group.
         *   volume(vol, id) -> Sets the volume of passed sound id.
         * @return {Howl/Number} Returns self or current volume.
         */
        volume: function() {
          var self = this;
          var args = arguments;
          var vol, id;
          if (args.length === 0) {
            return self._volume;
          } else if (args.length === 1 || args.length === 2 && typeof args[1] === "undefined") {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              vol = parseFloat(args[0]);
            }
          } else if (args.length >= 2) {
            vol = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "volume",
                action: function() {
                  self.volume.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._volume = vol;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                sound._volume = vol;
                if (!args[2]) {
                  self._stopFade(id[i]);
                }
                if (self._webAudio && sound._node && !sound._muted) {
                  sound._node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                } else if (sound._node && !sound._muted) {
                  sound._node.volume = vol * Howler3.volume();
                }
                self._emit("volume", sound._id);
              }
            }
          } else {
            sound = id ? self._soundById(id) : self._sounds[0];
            return sound ? sound._volume : 0;
          }
          return self;
        },
        /**
         * Fade a currently playing sound between two volumes (if no id is passed, all sounds will fade).
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id (omit to fade all sounds).
         * @return {Howl}
         */
        fade: function(from, to, len, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "fade",
              action: function() {
                self.fade(from, to, len, id);
              }
            });
            return self;
          }
          from = Math.min(Math.max(0, parseFloat(from)), 1);
          to = Math.min(Math.max(0, parseFloat(to)), 1);
          len = parseFloat(len);
          self.volume(from, id);
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (!id) {
                self._stopFade(ids[i]);
              }
              if (self._webAudio && !sound._muted) {
                var currentTime = Howler3.ctx.currentTime;
                var end = currentTime + len / 1e3;
                sound._volume = from;
                sound._node.gain.setValueAtTime(from, currentTime);
                sound._node.gain.linearRampToValueAtTime(to, end);
              }
              self._startFadeInterval(sound, from, to, len, ids[i], typeof id === "undefined");
            }
          }
          return self;
        },
        /**
         * Starts the internal interval to fade a sound.
         * @param  {Object} sound Reference to sound to fade.
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id to fade.
         * @param  {Boolean} isGroup   If true, set the volume on the group.
         */
        _startFadeInterval: function(sound, from, to, len, id, isGroup) {
          var self = this;
          var vol = from;
          var diff = to - from;
          var steps = Math.abs(diff / 0.01);
          var stepLen = Math.max(4, steps > 0 ? len / steps : len);
          var lastTick = Date.now();
          sound._fadeTo = to;
          sound._interval = setInterval(function() {
            var tick = (Date.now() - lastTick) / len;
            lastTick = Date.now();
            vol += diff * tick;
            vol = Math.round(vol * 100) / 100;
            if (diff < 0) {
              vol = Math.max(to, vol);
            } else {
              vol = Math.min(to, vol);
            }
            if (self._webAudio) {
              sound._volume = vol;
            } else {
              self.volume(vol, sound._id, true);
            }
            if (isGroup) {
              self._volume = vol;
            }
            if (to < from && vol <= to || to > from && vol >= to) {
              clearInterval(sound._interval);
              sound._interval = null;
              sound._fadeTo = null;
              self.volume(to, sound._id);
              self._emit("fade", sound._id);
            }
          }, stepLen);
        },
        /**
         * Internal method that stops the currently playing fade when
         * a new fade starts, volume is changed or the sound is stopped.
         * @param  {Number} id The sound id.
         * @return {Howl}
         */
        _stopFade: function(id) {
          var self = this;
          var sound = self._soundById(id);
          if (sound && sound._interval) {
            if (self._webAudio) {
              sound._node.gain.cancelScheduledValues(Howler3.ctx.currentTime);
            }
            clearInterval(sound._interval);
            sound._interval = null;
            self.volume(sound._fadeTo, id);
            sound._fadeTo = null;
            self._emit("fade", id);
          }
          return self;
        },
        /**
         * Get/set the loop parameter on a sound. This method can optionally take 0, 1 or 2 arguments.
         *   loop() -> Returns the group's loop value.
         *   loop(id) -> Returns the sound id's loop value.
         *   loop(loop) -> Sets the loop value for all sounds in this Howl group.
         *   loop(loop, id) -> Sets the loop value of passed sound id.
         * @return {Howl/Boolean} Returns self or current loop value.
         */
        loop: function() {
          var self = this;
          var args = arguments;
          var loop, id, sound;
          if (args.length === 0) {
            return self._loop;
          } else if (args.length === 1) {
            if (typeof args[0] === "boolean") {
              loop = args[0];
              self._loop = loop;
            } else {
              sound = self._soundById(parseInt(args[0], 10));
              return sound ? sound._loop : false;
            }
          } else if (args.length === 2) {
            loop = args[0];
            id = parseInt(args[1], 10);
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            sound = self._soundById(ids[i]);
            if (sound) {
              sound._loop = loop;
              if (self._webAudio && sound._node && sound._node.bufferSource) {
                sound._node.bufferSource.loop = loop;
                if (loop) {
                  sound._node.bufferSource.loopStart = sound._start || 0;
                  sound._node.bufferSource.loopEnd = sound._stop;
                  if (self.playing(ids[i])) {
                    self.pause(ids[i], true);
                    self.play(ids[i], true);
                  }
                }
              }
            }
          }
          return self;
        },
        /**
         * Get/set the playback rate of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   rate() -> Returns the first sound node's current playback rate.
         *   rate(id) -> Returns the sound id's current playback rate.
         *   rate(rate) -> Sets the playback rate of all sounds in this Howl group.
         *   rate(rate, id) -> Sets the playback rate of passed sound id.
         * @return {Howl/Number} Returns self or the current playback rate.
         */
        rate: function() {
          var self = this;
          var args = arguments;
          var rate, id;
          if (args.length === 0) {
            id = self._sounds[0]._id;
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              rate = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            rate = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof rate === "number") {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "rate",
                action: function() {
                  self.rate.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._rate = rate;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                if (self.playing(id[i])) {
                  sound._rateSeek = self.seek(id[i]);
                  sound._playStart = self._webAudio ? Howler3.ctx.currentTime : sound._playStart;
                }
                sound._rate = rate;
                if (self._webAudio && sound._node && sound._node.bufferSource) {
                  sound._node.bufferSource.playbackRate.setValueAtTime(rate, Howler3.ctx.currentTime);
                } else if (sound._node) {
                  sound._node.playbackRate = rate;
                }
                var seek = self.seek(id[i]);
                var duration = (self._sprite[sound._sprite][0] + self._sprite[sound._sprite][1]) / 1e3 - seek;
                var timeout = duration * 1e3 / Math.abs(sound._rate);
                if (self._endTimers[id[i]] || !sound._paused) {
                  self._clearTimer(id[i]);
                  self._endTimers[id[i]] = setTimeout(self._ended.bind(self, sound), timeout);
                }
                self._emit("rate", sound._id);
              }
            }
          } else {
            sound = self._soundById(id);
            return sound ? sound._rate : self._rate;
          }
          return self;
        },
        /**
         * Get/set the seek position of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   seek() -> Returns the first sound node's current seek position.
         *   seek(id) -> Returns the sound id's current seek position.
         *   seek(seek) -> Sets the seek position of the first sound node.
         *   seek(seek, id) -> Sets the seek position of passed sound id.
         * @return {Howl/Number} Returns self or the current seek position.
         */
        seek: function() {
          var self = this;
          var args = arguments;
          var seek, id;
          if (args.length === 0) {
            if (self._sounds.length) {
              id = self._sounds[0]._id;
            }
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else if (self._sounds.length) {
              id = self._sounds[0]._id;
              seek = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            seek = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          if (typeof id === "undefined") {
            return 0;
          }
          if (typeof seek === "number" && (self._state !== "loaded" || self._playLock)) {
            self._queue.push({
              event: "seek",
              action: function() {
                self.seek.apply(self, args);
              }
            });
            return self;
          }
          var sound = self._soundById(id);
          if (sound) {
            if (typeof seek === "number" && seek >= 0) {
              var playing = self.playing(id);
              if (playing) {
                self.pause(id, true);
              }
              sound._seek = seek;
              sound._ended = false;
              self._clearTimer(id);
              if (!self._webAudio && sound._node && !isNaN(sound._node.duration)) {
                sound._node.currentTime = seek;
              }
              var seekAndEmit = function() {
                if (playing) {
                  self.play(id, true);
                }
                self._emit("seek", id);
              };
              if (playing && !self._webAudio) {
                var emitSeek = function() {
                  if (!self._playLock) {
                    seekAndEmit();
                  } else {
                    setTimeout(emitSeek, 0);
                  }
                };
                setTimeout(emitSeek, 0);
              } else {
                seekAndEmit();
              }
            } else {
              if (self._webAudio) {
                var realTime = self.playing(id) ? Howler3.ctx.currentTime - sound._playStart : 0;
                var rateSeek = sound._rateSeek ? sound._rateSeek - sound._seek : 0;
                return sound._seek + (rateSeek + realTime * Math.abs(sound._rate));
              } else {
                return sound._node.currentTime;
              }
            }
          }
          return self;
        },
        /**
         * Check if a specific sound is currently playing or not (if id is provided), or check if at least one of the sounds in the group is playing or not.
         * @param  {Number}  id The sound id to check. If none is passed, the whole sound group is checked.
         * @return {Boolean} True if playing and false if not.
         */
        playing: function(id) {
          var self = this;
          if (typeof id === "number") {
            var sound = self._soundById(id);
            return sound ? !sound._paused : false;
          }
          for (var i = 0; i < self._sounds.length; i++) {
            if (!self._sounds[i]._paused) {
              return true;
            }
          }
          return false;
        },
        /**
         * Get the duration of this sound. Passing a sound id will return the sprite duration.
         * @param  {Number} id The sound id to check. If none is passed, return full source duration.
         * @return {Number} Audio duration in seconds.
         */
        duration: function(id) {
          var self = this;
          var duration = self._duration;
          var sound = self._soundById(id);
          if (sound) {
            duration = self._sprite[sound._sprite][1] / 1e3;
          }
          return duration;
        },
        /**
         * Returns the current loaded state of this Howl.
         * @return {String} 'unloaded', 'loading', 'loaded'
         */
        state: function() {
          return this._state;
        },
        /**
         * Unload and destroy the current Howl object.
         * This will immediately stop all sound instances attached to this group.
         */
        unload: function() {
          var self = this;
          var sounds = self._sounds;
          for (var i = 0; i < sounds.length; i++) {
            if (!sounds[i]._paused) {
              self.stop(sounds[i]._id);
            }
            if (!self._webAudio) {
              self._clearSound(sounds[i]._node);
              sounds[i]._node.removeEventListener("error", sounds[i]._errorFn, false);
              sounds[i]._node.removeEventListener(Howler3._canPlayEvent, sounds[i]._loadFn, false);
              sounds[i]._node.removeEventListener("ended", sounds[i]._endFn, false);
              Howler3._releaseHtml5Audio(sounds[i]._node);
            }
            delete sounds[i]._node;
            self._clearTimer(sounds[i]._id);
          }
          var index = Howler3._howls.indexOf(self);
          if (index >= 0) {
            Howler3._howls.splice(index, 1);
          }
          var remCache = true;
          for (i = 0; i < Howler3._howls.length; i++) {
            if (Howler3._howls[i]._src === self._src || self._src.indexOf(Howler3._howls[i]._src) >= 0) {
              remCache = false;
              break;
            }
          }
          if (cache && remCache) {
            delete cache[self._src];
          }
          Howler3.noAudio = false;
          self._state = "unloaded";
          self._sounds = [];
          self = null;
          return null;
        },
        /**
         * Listen to a custom event.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @param  {Number}   once  (INTERNAL) Marks event to fire only once.
         * @return {Howl}
         */
        on: function(event, fn, id, once) {
          var self = this;
          var events = self["_on" + event];
          if (typeof fn === "function") {
            events.push(once ? { id, fn, once } : { id, fn });
          }
          return self;
        },
        /**
         * Remove a custom event. Call without parameters to remove all events.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to remove. Leave empty to remove all.
         * @param  {Number}   id    (optional) Only remove events for this sound.
         * @return {Howl}
         */
        off: function(event, fn, id) {
          var self = this;
          var events = self["_on" + event];
          var i = 0;
          if (typeof fn === "number") {
            id = fn;
            fn = null;
          }
          if (fn || id) {
            for (i = 0; i < events.length; i++) {
              var isId = id === events[i].id;
              if (fn === events[i].fn && isId || !fn && isId) {
                events.splice(i, 1);
                break;
              }
            }
          } else if (event) {
            self["_on" + event] = [];
          } else {
            var keys = Object.keys(self);
            for (i = 0; i < keys.length; i++) {
              if (keys[i].indexOf("_on") === 0 && Array.isArray(self[keys[i]])) {
                self[keys[i]] = [];
              }
            }
          }
          return self;
        },
        /**
         * Listen to a custom event and remove it once fired.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @return {Howl}
         */
        once: function(event, fn, id) {
          var self = this;
          self.on(event, fn, id, 1);
          return self;
        },
        /**
         * Emit all events of a specific type and pass the sound id.
         * @param  {String} event Event name.
         * @param  {Number} id    Sound ID.
         * @param  {Number} msg   Message to go with event.
         * @return {Howl}
         */
        _emit: function(event, id, msg) {
          var self = this;
          var events = self["_on" + event];
          for (var i = events.length - 1; i >= 0; i--) {
            if (!events[i].id || events[i].id === id || event === "load") {
              setTimeout(function(fn) {
                fn.call(this, id, msg);
              }.bind(self, events[i].fn), 0);
              if (events[i].once) {
                self.off(event, events[i].fn, events[i].id);
              }
            }
          }
          self._loadQueue(event);
          return self;
        },
        /**
         * Queue of actions initiated before the sound has loaded.
         * These will be called in sequence, with the next only firing
         * after the previous has finished executing (even if async like play).
         * @return {Howl}
         */
        _loadQueue: function(event) {
          var self = this;
          if (self._queue.length > 0) {
            var task = self._queue[0];
            if (task.event === event) {
              self._queue.shift();
              self._loadQueue();
            }
            if (!event) {
              task.action();
            }
          }
          return self;
        },
        /**
         * Fired when playback ends at the end of the duration.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _ended: function(sound) {
          var self = this;
          var sprite = sound._sprite;
          if (!self._webAudio && sound._node && !sound._node.paused && !sound._node.ended && sound._node.currentTime < sound._stop) {
            setTimeout(self._ended.bind(self, sound), 100);
            return self;
          }
          var loop = !!(sound._loop || self._sprite[sprite][2]);
          self._emit("end", sound._id);
          if (!self._webAudio && loop) {
            self.stop(sound._id, true).play(sound._id);
          }
          if (self._webAudio && loop) {
            self._emit("play", sound._id);
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            sound._playStart = Howler3.ctx.currentTime;
            var timeout = (sound._stop - sound._start) * 1e3 / Math.abs(sound._rate);
            self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
          }
          if (self._webAudio && !loop) {
            sound._paused = true;
            sound._ended = true;
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            self._clearTimer(sound._id);
            self._cleanBuffer(sound._node);
            Howler3._autoSuspend();
          }
          if (!self._webAudio && !loop) {
            self.stop(sound._id, true);
          }
          return self;
        },
        /**
         * Clear the end timer for a sound playback.
         * @param  {Number} id The sound ID.
         * @return {Howl}
         */
        _clearTimer: function(id) {
          var self = this;
          if (self._endTimers[id]) {
            if (typeof self._endTimers[id] !== "function") {
              clearTimeout(self._endTimers[id]);
            } else {
              var sound = self._soundById(id);
              if (sound && sound._node) {
                sound._node.removeEventListener("ended", self._endTimers[id], false);
              }
            }
            delete self._endTimers[id];
          }
          return self;
        },
        /**
         * Return the sound identified by this ID, or return null.
         * @param  {Number} id Sound ID
         * @return {Object}    Sound object or null.
         */
        _soundById: function(id) {
          var self = this;
          for (var i = 0; i < self._sounds.length; i++) {
            if (id === self._sounds[i]._id) {
              return self._sounds[i];
            }
          }
          return null;
        },
        /**
         * Return an inactive sound from the pool or create a new one.
         * @return {Sound} Sound playback object.
         */
        _inactiveSound: function() {
          var self = this;
          self._drain();
          for (var i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              return self._sounds[i].reset();
            }
          }
          return new Sound2(self);
        },
        /**
         * Drain excess inactive sounds from the pool.
         */
        _drain: function() {
          var self = this;
          var limit = self._pool;
          var cnt = 0;
          var i = 0;
          if (self._sounds.length < limit) {
            return;
          }
          for (i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              cnt++;
            }
          }
          for (i = self._sounds.length - 1; i >= 0; i--) {
            if (cnt <= limit) {
              return;
            }
            if (self._sounds[i]._ended) {
              if (self._webAudio && self._sounds[i]._node) {
                self._sounds[i]._node.disconnect(0);
              }
              self._sounds.splice(i, 1);
              cnt--;
            }
          }
        },
        /**
         * Get all ID's from the sounds pool.
         * @param  {Number} id Only return one ID if one is passed.
         * @return {Array}    Array of IDs.
         */
        _getSoundIds: function(id) {
          var self = this;
          if (typeof id === "undefined") {
            var ids = [];
            for (var i = 0; i < self._sounds.length; i++) {
              ids.push(self._sounds[i]._id);
            }
            return ids;
          } else {
            return [id];
          }
        },
        /**
         * Load the sound back into the buffer source.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _refreshBuffer: function(sound) {
          var self = this;
          sound._node.bufferSource = Howler3.ctx.createBufferSource();
          sound._node.bufferSource.buffer = cache[self._src];
          if (sound._panner) {
            sound._node.bufferSource.connect(sound._panner);
          } else {
            sound._node.bufferSource.connect(sound._node);
          }
          sound._node.bufferSource.loop = sound._loop;
          if (sound._loop) {
            sound._node.bufferSource.loopStart = sound._start || 0;
            sound._node.bufferSource.loopEnd = sound._stop || 0;
          }
          sound._node.bufferSource.playbackRate.setValueAtTime(sound._rate, Howler3.ctx.currentTime);
          return self;
        },
        /**
         * Prevent memory leaks by cleaning up the buffer source after playback.
         * @param  {Object} node Sound's audio node containing the buffer source.
         * @return {Howl}
         */
        _cleanBuffer: function(node) {
          var self = this;
          var isIOS = Howler3._navigator && Howler3._navigator.vendor.indexOf("Apple") >= 0;
          if (!node.bufferSource) {
            return self;
          }
          if (Howler3._scratchBuffer && node.bufferSource) {
            node.bufferSource.onended = null;
            node.bufferSource.disconnect(0);
            if (isIOS) {
              try {
                node.bufferSource.buffer = Howler3._scratchBuffer;
              } catch (e) {
              }
            }
          }
          node.bufferSource = null;
          return self;
        },
        /**
         * Set the source to a 0-second silence to stop any downloading (except in IE).
         * @param  {Object} node Audio node to clear.
         */
        _clearSound: function(node) {
          var checkIE = /MSIE |Trident\//.test(Howler3._navigator && Howler3._navigator.userAgent);
          if (!checkIE) {
            node.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
          }
        }
      };
      var Sound2 = function(howl) {
        this._parent = howl;
        this.init();
      };
      Sound2.prototype = {
        /**
         * Initialize a new Sound object.
         * @return {Sound}
         */
        init: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          parent._sounds.push(self);
          self.create();
          return self;
        },
        /**
         * Create and setup a new sound object, whether HTML5 Audio or Web Audio.
         * @return {Sound}
         */
        create: function() {
          var self = this;
          var parent = self._parent;
          var volume = Howler3._muted || self._muted || self._parent._muted ? 0 : self._volume;
          if (parent._webAudio) {
            self._node = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
            self._node.gain.setValueAtTime(volume, Howler3.ctx.currentTime);
            self._node.paused = true;
            self._node.connect(Howler3.masterGain);
          } else if (!Howler3.noAudio) {
            self._node = Howler3._obtainHtml5Audio();
            self._errorFn = self._errorListener.bind(self);
            self._node.addEventListener("error", self._errorFn, false);
            self._loadFn = self._loadListener.bind(self);
            self._node.addEventListener(Howler3._canPlayEvent, self._loadFn, false);
            self._endFn = self._endListener.bind(self);
            self._node.addEventListener("ended", self._endFn, false);
            self._node.src = parent._src;
            self._node.preload = parent._preload === true ? "auto" : parent._preload;
            self._node.volume = volume * Howler3.volume();
            self._node.load();
          }
          return self;
        },
        /**
         * Reset the parameters of this sound to the original state (for recycle).
         * @return {Sound}
         */
        reset: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._rateSeek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          return self;
        },
        /**
         * HTML5 Audio error listener callback.
         */
        _errorListener: function() {
          var self = this;
          self._parent._emit("loaderror", self._id, self._node.error ? self._node.error.code : 0);
          self._node.removeEventListener("error", self._errorFn, false);
        },
        /**
         * HTML5 Audio canplaythrough listener callback.
         */
        _loadListener: function() {
          var self = this;
          var parent = self._parent;
          parent._duration = Math.ceil(self._node.duration * 10) / 10;
          if (Object.keys(parent._sprite).length === 0) {
            parent._sprite = { __default: [0, parent._duration * 1e3] };
          }
          if (parent._state !== "loaded") {
            parent._state = "loaded";
            parent._emit("load");
            parent._loadQueue();
          }
          self._node.removeEventListener(Howler3._canPlayEvent, self._loadFn, false);
        },
        /**
         * HTML5 Audio ended listener callback.
         */
        _endListener: function() {
          var self = this;
          var parent = self._parent;
          if (parent._duration === Infinity) {
            parent._duration = Math.ceil(self._node.duration * 10) / 10;
            if (parent._sprite.__default[1] === Infinity) {
              parent._sprite.__default[1] = parent._duration * 1e3;
            }
            parent._ended(self);
          }
          self._node.removeEventListener("ended", self._endFn, false);
        }
      };
      var cache = {};
      var loadBuffer = function(self) {
        var url = self._src;
        if (cache[url]) {
          self._duration = cache[url].duration;
          loadSound(self);
          return;
        }
        if (/^data:[^;]+;base64,/.test(url)) {
          var data = atob(url.split(",")[1]);
          var dataView = new Uint8Array(data.length);
          for (var i = 0; i < data.length; ++i) {
            dataView[i] = data.charCodeAt(i);
          }
          decodeAudioData(dataView.buffer, self);
        } else {
          var xhr = new XMLHttpRequest();
          xhr.open(self._xhr.method, url, true);
          xhr.withCredentials = self._xhr.withCredentials;
          xhr.responseType = "arraybuffer";
          if (self._xhr.headers) {
            Object.keys(self._xhr.headers).forEach(function(key) {
              xhr.setRequestHeader(key, self._xhr.headers[key]);
            });
          }
          xhr.onload = function() {
            var code = (xhr.status + "")[0];
            if (code !== "0" && code !== "2" && code !== "3") {
              self._emit("loaderror", null, "Failed loading audio file with status: " + xhr.status + ".");
              return;
            }
            decodeAudioData(xhr.response, self);
          };
          xhr.onerror = function() {
            if (self._webAudio) {
              self._html5 = true;
              self._webAudio = false;
              self._sounds = [];
              delete cache[url];
              self.load();
            }
          };
          safeXhrSend(xhr);
        }
      };
      var safeXhrSend = function(xhr) {
        try {
          xhr.send();
        } catch (e) {
          xhr.onerror();
        }
      };
      var decodeAudioData = function(arraybuffer, self) {
        var error = function() {
          self._emit("loaderror", null, "Decoding audio data failed.");
        };
        var success = function(buffer) {
          if (buffer && self._sounds.length > 0) {
            cache[self._src] = buffer;
            loadSound(self, buffer);
          } else {
            error();
          }
        };
        if (typeof Promise !== "undefined" && Howler3.ctx.decodeAudioData.length === 1) {
          Howler3.ctx.decodeAudioData(arraybuffer).then(success).catch(error);
        } else {
          Howler3.ctx.decodeAudioData(arraybuffer, success, error);
        }
      };
      var loadSound = function(self, buffer) {
        if (buffer && !self._duration) {
          self._duration = buffer.duration;
        }
        if (Object.keys(self._sprite).length === 0) {
          self._sprite = { __default: [0, self._duration * 1e3] };
        }
        if (self._state !== "loaded") {
          self._state = "loaded";
          self._emit("load");
          self._loadQueue();
        }
      };
      var setupAudioContext = function() {
        if (!Howler3.usingWebAudio) {
          return;
        }
        try {
          if (typeof AudioContext !== "undefined") {
            Howler3.ctx = new AudioContext();
          } else if (typeof webkitAudioContext !== "undefined") {
            Howler3.ctx = new webkitAudioContext();
          } else {
            Howler3.usingWebAudio = false;
          }
        } catch (e) {
          Howler3.usingWebAudio = false;
        }
        if (!Howler3.ctx) {
          Howler3.usingWebAudio = false;
        }
        var iOS = /iP(hone|od|ad)/.test(Howler3._navigator && Howler3._navigator.platform);
        var appVersion = Howler3._navigator && Howler3._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/);
        var version = appVersion ? parseInt(appVersion[1], 10) : null;
        if (iOS && version && version < 9) {
          var safari = /safari/.test(Howler3._navigator && Howler3._navigator.userAgent.toLowerCase());
          if (Howler3._navigator && !safari) {
            Howler3.usingWebAudio = false;
          }
        }
        if (Howler3.usingWebAudio) {
          Howler3.masterGain = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
          Howler3.masterGain.gain.setValueAtTime(Howler3._muted ? 0 : Howler3._volume, Howler3.ctx.currentTime);
          Howler3.masterGain.connect(Howler3.ctx.destination);
        }
        Howler3._setup();
      };
      if (typeof define === "function" && define.amd) {
        define([], function() {
          return {
            Howler: Howler3,
            Howl: Howl3
          };
        });
      }
      if (typeof exports !== "undefined") {
        exports.Howler = Howler3;
        exports.Howl = Howl3;
      }
      if (typeof global !== "undefined") {
        global.HowlerGlobal = HowlerGlobal2;
        global.Howler = Howler3;
        global.Howl = Howl3;
        global.Sound = Sound2;
      } else if (typeof window !== "undefined") {
        window.HowlerGlobal = HowlerGlobal2;
        window.Howler = Howler3;
        window.Howl = Howl3;
        window.Sound = Sound2;
      }
    })();
    (function() {
      "use strict";
      HowlerGlobal.prototype._pos = [0, 0, 0];
      HowlerGlobal.prototype._orientation = [0, 0, -1, 0, 1, 0];
      HowlerGlobal.prototype.stereo = function(pan) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        for (var i = self._howls.length - 1; i >= 0; i--) {
          self._howls[i].stereo(pan);
        }
        return self;
      };
      HowlerGlobal.prototype.pos = function(x, y, z) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        y = typeof y !== "number" ? self._pos[1] : y;
        z = typeof z !== "number" ? self._pos[2] : z;
        if (typeof x === "number") {
          self._pos = [x, y, z];
          if (typeof self.ctx.listener.positionX !== "undefined") {
            self.ctx.listener.positionX.setTargetAtTime(self._pos[0], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionY.setTargetAtTime(self._pos[1], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionZ.setTargetAtTime(self._pos[2], Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setPosition(self._pos[0], self._pos[1], self._pos[2]);
          }
        } else {
          return self._pos;
        }
        return self;
      };
      HowlerGlobal.prototype.orientation = function(x, y, z, xUp, yUp, zUp) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        var or = self._orientation;
        y = typeof y !== "number" ? or[1] : y;
        z = typeof z !== "number" ? or[2] : z;
        xUp = typeof xUp !== "number" ? or[3] : xUp;
        yUp = typeof yUp !== "number" ? or[4] : yUp;
        zUp = typeof zUp !== "number" ? or[5] : zUp;
        if (typeof x === "number") {
          self._orientation = [x, y, z, xUp, yUp, zUp];
          if (typeof self.ctx.listener.forwardX !== "undefined") {
            self.ctx.listener.forwardX.setTargetAtTime(x, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardY.setTargetAtTime(y, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardZ.setTargetAtTime(z, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upX.setTargetAtTime(xUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upY.setTargetAtTime(yUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upZ.setTargetAtTime(zUp, Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setOrientation(x, y, z, xUp, yUp, zUp);
          }
        } else {
          return or;
        }
        return self;
      };
      Howl.prototype.init = /* @__PURE__ */ (function(_super) {
        return function(o) {
          var self = this;
          self._orientation = o.orientation || [1, 0, 0];
          self._stereo = o.stereo || null;
          self._pos = o.pos || null;
          self._pannerAttr = {
            coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : 360,
            coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : 360,
            coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : 0,
            distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : "inverse",
            maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : 1e4,
            panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : "HRTF",
            refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : 1,
            rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : 1
          };
          self._onstereo = o.onstereo ? [{ fn: o.onstereo }] : [];
          self._onpos = o.onpos ? [{ fn: o.onpos }] : [];
          self._onorientation = o.onorientation ? [{ fn: o.onorientation }] : [];
          return _super.call(this, o);
        };
      })(Howl.prototype.init);
      Howl.prototype.stereo = function(pan, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "stereo",
            action: function() {
              self.stereo(pan, id);
            }
          });
          return self;
        }
        var pannerType = typeof Howler.ctx.createStereoPanner === "undefined" ? "spatial" : "stereo";
        if (typeof id === "undefined") {
          if (typeof pan === "number") {
            self._stereo = pan;
            self._pos = [pan, 0, 0];
          } else {
            return self._stereo;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof pan === "number") {
              sound._stereo = pan;
              sound._pos = [pan, 0, 0];
              if (sound._node) {
                sound._pannerAttr.panningModel = "equalpower";
                if (!sound._panner || !sound._panner.pan) {
                  setupPanner(sound, pannerType);
                }
                if (pannerType === "spatial") {
                  if (typeof sound._panner.positionX !== "undefined") {
                    sound._panner.positionX.setValueAtTime(pan, Howler.ctx.currentTime);
                    sound._panner.positionY.setValueAtTime(0, Howler.ctx.currentTime);
                    sound._panner.positionZ.setValueAtTime(0, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setPosition(pan, 0, 0);
                  }
                } else {
                  sound._panner.pan.setValueAtTime(pan, Howler.ctx.currentTime);
                }
              }
              self._emit("stereo", sound._id);
            } else {
              return sound._stereo;
            }
          }
        }
        return self;
      };
      Howl.prototype.pos = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "pos",
            action: function() {
              self.pos(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? 0 : y;
        z = typeof z !== "number" ? -0.5 : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._pos = [x, y, z];
          } else {
            return self._pos;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._pos = [x, y, z];
              if (sound._node) {
                if (!sound._panner || sound._panner.pan) {
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.positionX !== "undefined") {
                  sound._panner.positionX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.positionY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.positionZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setPosition(x, y, z);
                }
              }
              self._emit("pos", sound._id);
            } else {
              return sound._pos;
            }
          }
        }
        return self;
      };
      Howl.prototype.orientation = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "orientation",
            action: function() {
              self.orientation(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? self._orientation[1] : y;
        z = typeof z !== "number" ? self._orientation[2] : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._orientation = [x, y, z];
          } else {
            return self._orientation;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._orientation = [x, y, z];
              if (sound._node) {
                if (!sound._panner) {
                  if (!sound._pos) {
                    sound._pos = self._pos || [0, 0, -0.5];
                  }
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.orientationX !== "undefined") {
                  sound._panner.orientationX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.orientationY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.orientationZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setOrientation(x, y, z);
                }
              }
              self._emit("orientation", sound._id);
            } else {
              return sound._orientation;
            }
          }
        }
        return self;
      };
      Howl.prototype.pannerAttr = function() {
        var self = this;
        var args = arguments;
        var o, id, sound;
        if (!self._webAudio) {
          return self;
        }
        if (args.length === 0) {
          return self._pannerAttr;
        } else if (args.length === 1) {
          if (typeof args[0] === "object") {
            o = args[0];
            if (typeof id === "undefined") {
              if (!o.pannerAttr) {
                o.pannerAttr = {
                  coneInnerAngle: o.coneInnerAngle,
                  coneOuterAngle: o.coneOuterAngle,
                  coneOuterGain: o.coneOuterGain,
                  distanceModel: o.distanceModel,
                  maxDistance: o.maxDistance,
                  refDistance: o.refDistance,
                  rolloffFactor: o.rolloffFactor,
                  panningModel: o.panningModel
                };
              }
              self._pannerAttr = {
                coneInnerAngle: typeof o.pannerAttr.coneInnerAngle !== "undefined" ? o.pannerAttr.coneInnerAngle : self._coneInnerAngle,
                coneOuterAngle: typeof o.pannerAttr.coneOuterAngle !== "undefined" ? o.pannerAttr.coneOuterAngle : self._coneOuterAngle,
                coneOuterGain: typeof o.pannerAttr.coneOuterGain !== "undefined" ? o.pannerAttr.coneOuterGain : self._coneOuterGain,
                distanceModel: typeof o.pannerAttr.distanceModel !== "undefined" ? o.pannerAttr.distanceModel : self._distanceModel,
                maxDistance: typeof o.pannerAttr.maxDistance !== "undefined" ? o.pannerAttr.maxDistance : self._maxDistance,
                refDistance: typeof o.pannerAttr.refDistance !== "undefined" ? o.pannerAttr.refDistance : self._refDistance,
                rolloffFactor: typeof o.pannerAttr.rolloffFactor !== "undefined" ? o.pannerAttr.rolloffFactor : self._rolloffFactor,
                panningModel: typeof o.pannerAttr.panningModel !== "undefined" ? o.pannerAttr.panningModel : self._panningModel
              };
            }
          } else {
            sound = self._soundById(parseInt(args[0], 10));
            return sound ? sound._pannerAttr : self._pannerAttr;
          }
        } else if (args.length === 2) {
          o = args[0];
          id = parseInt(args[1], 10);
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          sound = self._soundById(ids[i]);
          if (sound) {
            var pa = sound._pannerAttr;
            pa = {
              coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : pa.coneInnerAngle,
              coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : pa.coneOuterAngle,
              coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : pa.coneOuterGain,
              distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : pa.distanceModel,
              maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : pa.maxDistance,
              refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : pa.refDistance,
              rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : pa.rolloffFactor,
              panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : pa.panningModel
            };
            var panner = sound._panner;
            if (!panner) {
              if (!sound._pos) {
                sound._pos = self._pos || [0, 0, -0.5];
              }
              setupPanner(sound, "spatial");
              panner = sound._panner;
            }
            panner.coneInnerAngle = pa.coneInnerAngle;
            panner.coneOuterAngle = pa.coneOuterAngle;
            panner.coneOuterGain = pa.coneOuterGain;
            panner.distanceModel = pa.distanceModel;
            panner.maxDistance = pa.maxDistance;
            panner.refDistance = pa.refDistance;
            panner.rolloffFactor = pa.rolloffFactor;
            panner.panningModel = pa.panningModel;
          }
        }
        return self;
      };
      Sound.prototype.init = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          _super.call(this);
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          }
        };
      })(Sound.prototype.init);
      Sound.prototype.reset = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          } else if (self._panner) {
            self._panner.disconnect(0);
            self._panner = void 0;
            parent._refreshBuffer(self);
          }
          return _super.call(this);
        };
      })(Sound.prototype.reset);
      var setupPanner = function(sound, type) {
        type = type || "spatial";
        if (type === "spatial") {
          sound._panner = Howler.ctx.createPanner();
          sound._panner.coneInnerAngle = sound._pannerAttr.coneInnerAngle;
          sound._panner.coneOuterAngle = sound._pannerAttr.coneOuterAngle;
          sound._panner.coneOuterGain = sound._pannerAttr.coneOuterGain;
          sound._panner.distanceModel = sound._pannerAttr.distanceModel;
          sound._panner.maxDistance = sound._pannerAttr.maxDistance;
          sound._panner.refDistance = sound._pannerAttr.refDistance;
          sound._panner.rolloffFactor = sound._pannerAttr.rolloffFactor;
          sound._panner.panningModel = sound._pannerAttr.panningModel;
          if (typeof sound._panner.positionX !== "undefined") {
            sound._panner.positionX.setValueAtTime(sound._pos[0], Howler.ctx.currentTime);
            sound._panner.positionY.setValueAtTime(sound._pos[1], Howler.ctx.currentTime);
            sound._panner.positionZ.setValueAtTime(sound._pos[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setPosition(sound._pos[0], sound._pos[1], sound._pos[2]);
          }
          if (typeof sound._panner.orientationX !== "undefined") {
            sound._panner.orientationX.setValueAtTime(sound._orientation[0], Howler.ctx.currentTime);
            sound._panner.orientationY.setValueAtTime(sound._orientation[1], Howler.ctx.currentTime);
            sound._panner.orientationZ.setValueAtTime(sound._orientation[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setOrientation(sound._orientation[0], sound._orientation[1], sound._orientation[2]);
          }
        } else {
          sound._panner = Howler.ctx.createStereoPanner();
          sound._panner.pan.setValueAtTime(sound._stereo, Howler.ctx.currentTime);
        }
        sound._panner.connect(sound._node);
        if (!sound._paused) {
          sound._parent.pause(sound._id, true).play(sound._id, true);
        }
      };
    })();
  }
});

// src/main.ts
import * as THREE6 from "three";
import { GLTFLoader as GLTFLoader2 } from "three/addons/loaders/GLTFLoader.js";

// src/audio.ts
var import_howler = __toESM(require_howler());
var AudioManager = class {
  bgm = null;
  sfx = {};
  unlocked = false;
  muted = false;
  bgmWanted = false;
  lastWarningTime = 0;
  lastMolePopTime = 0;
  finaleTimeouts = [];
  constructor() {
    this.bgm = new import_howler.Howl({
      src: ["assets/audio/bgm_climb.mp3"],
      loop: true,
      volume: 0.38,
      preload: true
    });
    const sfxConfig = {
      climb_step: { src: "assets/audio/climb_step.wav", volume: 0.36 },
      sidestep: { src: "assets/audio/sidestep.wav", volume: 0.55 },
      warning: { src: "assets/audio/warning.wav", volume: 0.34 },
      rock_hit: { src: "assets/audio/rock_hit.wav", volume: 0.72 },
      fall_gameover: { src: "assets/audio/fall_gameover.wav", volume: 0.65 },
      summit_fanfare: { src: "assets/audio/summit_fanfare.wav", volume: 0.8 },
      summit_cheer: { src: "assets/audio/summit_cheer.mp3", volume: 0.68 },
      confetti_pop: { src: "assets/audio/confetti_pop.wav", volume: 0.62 },
      ui_click: { src: "assets/audio/ui_click.wav", volume: 0.45 },
      gem_pickup: { src: "assets/audio/gem_pickup.wav", volume: 0.62 },
      mole_pop: { src: "assets/audio/mole_pop.wav", volume: 0.46 }
    };
    for (const key of Object.keys(sfxConfig)) {
      const cfg = sfxConfig[key];
      this.sfx[key] = new import_howler.Howl({
        src: [cfg.src],
        volume: cfg.volume,
        preload: true
      });
    }
  }
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      if (import_howler.Howler.ctx && import_howler.Howler.ctx.state === "suspended") {
        void import_howler.Howler.ctx.resume();
      }
    } catch {
    }
    if (this.bgmWanted && this.bgm && !this.bgm.playing() && !this.muted) {
      this.bgm.play();
    }
  }
  startBgm() {
    this.bgmWanted = true;
    if (!this.unlocked || this.muted || !this.bgm) return;
    if (!this.bgm.playing()) {
      this.bgm.volume(0.38);
      this.bgm.play();
    }
  }
  stopBgm() {
    this.bgmWanted = false;
    if (this.bgm && this.bgm.playing()) {
      this.bgm.stop();
    }
  }
  setBgmDuck(ducked) {
    if (!this.bgm) return;
    this.bgm.volume(ducked ? 0.14 : 0.38);
  }
  play(key) {
    if (!this.unlocked || this.muted) return;
    if (key === "warning") {
      const now = performance.now();
      if (now - this.lastWarningTime < 260) return;
      this.lastWarningTime = now;
    } else if (key === "mole_pop") {
      const now = performance.now();
      if (now - this.lastMolePopTime < 180) return;
      this.lastMolePopTime = now;
    }
    const sound = this.sfx[key];
    if (sound) {
      sound.play();
    }
  }
  /**
   * Triggers the full concert-finale audio celebration:
   * triumphant fanfare + energetic crowd cheering & applause + twin stage confetti cannon blasts
   * + sparkling WebAudio chime shimmer.
   */
  playSummitFinale() {
    this.stopSummitFinale();
    if (!this.unlocked || this.muted) return;
    this.play("summit_fanfare");
    this.play("summit_cheer");
    this.play("confetti_pop");
    this.playSynthSparkleArpeggio();
    const t1 = window.setTimeout(() => {
      if (!this.muted) this.play("confetti_pop");
    }, 220);
    const t2 = window.setTimeout(() => {
      if (!this.muted) this.playSynthSparkleArpeggio();
    }, 920);
    this.finaleTimeouts.push(t1, t2);
  }
  stopSummitFinale() {
    for (let i = 0; i < this.finaleTimeouts.length; i++) {
      window.clearTimeout(this.finaleTimeouts[i]);
    }
    this.finaleTimeouts.length = 0;
    this.sfx.summit_cheer?.stop();
    this.sfx.summit_fanfare?.stop();
  }
  /**
   * Lightweight procedural WebAudio star-chime arpeggio layered over confetti bursts.
   */
  playSynthSparkleArpeggio() {
    if (!this.unlocked || this.muted) return;
    const ctx = import_howler.Howler.ctx;
    if (!ctx || ctx.state !== "running") return;
    try {
      const now = ctx.currentTime;
      const notes = [1046.5, 1318.51, 1567.98, 2093, 2637.02];
      for (let i = 0; i < notes.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(notes[i], now + i * 0.055);
        gain.gain.setValueAtTime(1e-4, now + i * 0.055);
        gain.gain.linearRampToValueAtTime(0.065, now + i * 0.055 + 0.012);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + i * 0.055 + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.36);
      }
    } catch {
    }
  }
  toggleMute() {
    this.muted = !this.muted;
    import_howler.Howler.mute(this.muted);
    if (!this.muted && this.unlocked && this.bgmWanted && this.bgm && !this.bgm.playing()) {
      this.bgm.play();
    }
    return this.muted;
  }
  isMuted() {
    return this.muted;
  }
};

// src/climber.ts
import * as THREE2 from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// src/types.ts
var DIFFICULTIES = {
  easy: {
    id: "easy",
    labelJp: "\u304B\u3093\u305F\u3093",
    warningTime: 1.55,
    rockSpeed: 11.5,
    spawnInterval: 1.35,
    minSpawnInterval: 0.95,
    maxActiveRocks: 4,
    aimedBias: 0.35,
    rockRadius: 0.72
  },
  normal: {
    id: "normal",
    labelJp: "\u3075\u3064\u3046",
    warningTime: 1.15,
    rockSpeed: 16,
    spawnInterval: 0.95,
    minSpawnInterval: 0.62,
    maxActiveRocks: 6,
    aimedBias: 0.55,
    rockRadius: 0.76
  },
  hard: {
    id: "hard",
    labelJp: "\u3080\u305A\u304B\u3057\u3044",
    warningTime: 0.8,
    rockSpeed: 21.5,
    spawnInterval: 0.62,
    minSpawnInterval: 0.38,
    maxActiveRocks: 9,
    aimedBias: 0.72,
    rockRadius: 0.8
  }
};
var CLIFF_CONSTANTS = {
  SUMMIT_HEIGHT: 90,
  HALF_PLAY_WIDTH: 4.3,
  WALL_WIDTH: 11.6,
  CLIFF_Z: 0,
  PLAYER_Z: 0.42,
  MAX_LIVES: 3
};
function formatTime(seconds) {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const centis = Math.floor((clamped - Math.floor(clamped)) * 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(centis).padStart(2, "0")}`;
}

// src/world.ts
import * as THREE from "three";
function createToonGradientMap() {
  const colors = new Uint8Array([105, 170, 225, 255]);
  const tex = new THREE.DataTexture(colors, colors.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.userData.sharedToon = true;
  tex.needsUpdate = true;
  return tex;
}
function mergeMeshesToVertexColorGeometry(meshes, spaceRoot) {
  if (meshes.length === 0) return null;
  spaceRoot.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(spaceRoot.matrixWorld).invert();
  const relMat = new THREE.Matrix4();
  const normalMat = new THREE.Matrix3();
  const vPos = new THREE.Vector3();
  const vNorm = new THREE.Vector3();
  const col = new THREE.Color();
  let totalVerts = 0;
  let totalIndices = 0;
  for (let i = 0; i < meshes.length; i++) {
    const geo = meshes[i].geometry;
    const pos = geo.getAttribute("position");
    if (!pos) continue;
    totalVerts += pos.count;
    totalIndices += geo.index ? geo.index.count : pos.count;
  }
  if (totalVerts === 0) return null;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);
  let vOffset = 0;
  let iOffset = 0;
  for (let mIdx = 0; mIdx < meshes.length; mIdx++) {
    const mesh = meshes[mIdx];
    const geo = mesh.geometry;
    const pos = geo.getAttribute("position");
    if (!pos) continue;
    const norm = geo.getAttribute("normal");
    relMat.multiplyMatrices(invRoot, mesh.matrixWorld);
    normalMat.getNormalMatrix(relMat);
    const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const std = rawMat;
    if (std?.color) {
      col.copy(std.color);
    } else {
      col.setHex(16777215);
    }
    if (std?.emissive && std.emissive.getHex() !== 0) {
      col.r = Math.min(1, col.r + std.emissive.r * 0.45);
      col.g = Math.min(1, col.g + std.emissive.g * 0.45);
      col.b = Math.min(1, col.b + std.emissive.b * 0.45);
    }
    const count = pos.count;
    for (let i = 0; i < count; i++) {
      vPos.fromBufferAttribute(pos, i).applyMatrix4(relMat);
      const o3 = (vOffset + i) * 3;
      positions[o3] = vPos.x;
      positions[o3 + 1] = vPos.y;
      positions[o3 + 2] = vPos.z;
      if (norm) {
        vNorm.fromBufferAttribute(norm, i).applyMatrix3(normalMat).normalize();
      } else {
        vNorm.set(0, 1, 0);
      }
      normals[o3] = vNorm.x;
      normals[o3 + 1] = vNorm.y;
      normals[o3 + 2] = vNorm.z;
      colors[o3] = col.r;
      colors[o3 + 1] = col.g;
      colors[o3 + 2] = col.b;
    }
    if (geo.index) {
      const idxAttr = geo.index;
      for (let i = 0; i < idxAttr.count; i++) {
        indices[iOffset++] = idxAttr.getX(i) + vOffset;
      }
    } else {
      for (let i = 0; i < count; i++) {
        indices[iOffset++] = vOffset + i;
      }
    }
    vOffset += count;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  merged.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}
async function buildWorld(scene, loader, texLoader) {
  const gradientMap = createToonGradientMap();
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const skyGeo = new THREE.SphereGeometry(320, 16, 12);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(165063) },
      midColor: { value: new THREE.Color(3718648) },
      horizonColor: { value: new THREE.Color(14743551) },
      groundColor: { value: new THREE.Color(8246268) }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 groundColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.28, h);
          float t2 = smoothstep(0.22, 0.85, h);
          col = mix(horizonColor, midColor, t1);
          col = mix(col, topColor, t2);
        } else {
          col = mix(horizonColor, groundColor, smoothstep(0.0, -0.35, h));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.matrixAutoUpdate = false;
  skyMesh.updateMatrix();
  scene.add(skyMesh);
  scene.fog = new THREE.Fog(12380415, 95, 290);
  const hemi = new THREE.HemisphereLight(15661567, 8172354, 1.65);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(16775399, 2.25);
  sun.position.set(14, 20, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 60;
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 11;
  sun.shadow.camera.bottom = -9;
  sun.shadow.bias = -8e-4;
  scene.add(sun);
  scene.add(sun.target);
  const cliffTex = await texLoader.loadAsync("assets/textures/cliff_rock.png");
  cliffTex.colorSpace = THREE.SRGBColorSpace;
  cliffTex.wrapS = THREE.RepeatWrapping;
  cliffTex.wrapT = THREE.RepeatWrapping;
  cliffTex.minFilter = THREE.LinearMipmapNearestFilter;
  cliffTex.repeat.set(2.4, 17);
  const cliffMat = new THREE.MeshToonMaterial({
    map: cliffTex,
    color: new THREE.Color(16774368),
    gradientMap
  });
  const cliffSideTex = cliffTex.clone();
  cliffSideTex.needsUpdate = true;
  cliffSideTex.minFilter = THREE.LinearMipmapNearestFilter;
  cliffSideTex.repeat.set(1.5, 17);
  const cliffSideMat = new THREE.MeshToonMaterial({
    map: cliffSideTex,
    color: new THREE.Color(14467742),
    gradientMap
  });
  const wallH = CLIFF_CONSTANTS.SUMMIT_HEIGHT + 12;
  const wallDepth = 14;
  const wallGeo = new THREE.BoxGeometry(CLIFF_CONSTANTS.WALL_WIDTH, wallH, wallDepth);
  const wallMesh = new THREE.Mesh(wallGeo, cliffMat);
  wallMesh.position.set(0, CLIFF_CONSTANTS.SUMMIT_HEIGHT - wallH * 0.5, -wallDepth * 0.5);
  wallMesh.receiveShadow = true;
  wallMesh.castShadow = false;
  wallMesh.matrixAutoUpdate = false;
  wallMesh.updateMatrix();
  scene.add(wallMesh);
  const buttressGeo = new THREE.BoxGeometry(3.8, wallH + 1.2, wallDepth + 1.8);
  const railGeo = new THREE.CylinderGeometry(0.06, 0.06, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 1, 6);
  const railMat = new THREE.MeshToonMaterial({ color: 16722565, gradientMap });
  for (const sx of [-1, 1]) {
    const buttress = new THREE.Mesh(buttressGeo, cliffSideMat);
    buttress.position.set(
      sx * (CLIFF_CONSTANTS.WALL_WIDTH * 0.5 + 1.6),
      CLIFF_CONSTANTS.SUMMIT_HEIGHT - wallH * 0.5 - 0.6,
      -wallDepth * 0.5 + 0.5
    );
    buttress.receiveShadow = false;
    buttress.castShadow = false;
    buttress.matrixAutoUpdate = false;
    buttress.updateMatrix();
    scene.add(buttress);
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(sx * (CLIFF_CONSTANTS.HALF_PLAY_WIDTH + 0.65), CLIFF_CONSTANTS.SUMMIT_HEIGHT * 0.5, 0.14);
    rail.matrixAutoUpdate = false;
    rail.updateMatrix();
    scene.add(rail);
  }
  const grassMat = new THREE.MeshToonMaterial({ color: 4906624, gradientMap });
  const grassDarkMat = new THREE.MeshToonMaterial({ color: 2278750, gradientMap });
  const woodMat = new THREE.MeshToonMaterial({ color: 15116392, gradientMap });
  const basePlatform = new THREE.Mesh(new THREE.BoxGeometry(12.4, 1.2, 5), grassMat);
  basePlatform.position.set(0, -0.6, 2.4);
  basePlatform.receiveShadow = true;
  basePlatform.matrixAutoUpdate = false;
  basePlatform.updateMatrix();
  scene.add(basePlatform);
  const startDeck = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.25, 2.2), woodMat);
  startDeck.position.set(0, 0.05, 1.2);
  startDeck.receiveShadow = true;
  startDeck.matrixAutoUpdate = false;
  startDeck.updateMatrix();
  scene.add(startDeck);
  const holdColors = [16722565, 54527, 16765990, 10942254, 16743209];
  const holdGeo = new THREE.DodecahedronGeometry(0.22, 0);
  const holdMat = new THREE.MeshToonMaterial({ color: 16777215, gradientMap });
  let seed = 1337;
  const rand = () => {
    seed = seed * 16807 % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const holdTransforms = [];
  for (let y = 0.85; y < CLIFF_CONSTANTS.SUMMIT_HEIGHT - 0.6; y += 0.82) {
    const count = 4 + Math.floor(rand() * 2);
    for (let i = 0; i < count; i++) {
      const laneT = (i + 0.15 + rand() * 0.7) / count;
      const hx = (laneT * 2 - 1) * CLIFF_CONSTANTS.HALF_PLAY_WIDTH;
      const hy = y + (rand() - 0.5) * 0.36;
      holdTransforms.push({
        x: hx,
        y: hy,
        z: 0.06,
        sx: 1.05 + rand() * 0.45,
        sy: 0.62 + rand() * 0.38,
        rz: (rand() - 0.5) * 1.1,
        colorHex: holdColors[Math.floor(rand() * holdColors.length)]
      });
    }
  }
  const holdBucketCount = Math.ceil(CLIFF_CONSTANTS.SUMMIT_HEIGHT) + 2;
  const holdBuckets = Array.from(
    { length: holdBucketCount },
    () => []
  );
  const holdsInstanced = new THREE.InstancedMesh(holdGeo, holdMat, holdTransforms.length);
  holdsInstanced.castShadow = false;
  holdsInstanced.receiveShadow = false;
  for (let i = 0; i < holdTransforms.length; i++) {
    const h = holdTransforms[i];
    dummy.position.set(h.x, h.y, h.z);
    dummy.rotation.set(0, 0, h.rz);
    dummy.scale.set(h.sx, h.sy, 0.55);
    dummy.updateMatrix();
    holdsInstanced.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(h.colorHex);
    holdsInstanced.setColorAt(i, tmpColor);
    const bIdx = Math.max(0, Math.min(holdBucketCount - 1, Math.floor(h.y)));
    holdBuckets[bIdx].push({ x: h.x, y: h.y, z: h.z + 0.045 });
  }
  holdsInstanced.instanceMatrix.needsUpdate = true;
  if (holdsInstanced.instanceColor) holdsInstanced.instanceColor.needsUpdate = true;
  holdsInstanced.matrixAutoUpdate = false;
  holdsInstanced.updateMatrix();
  scene.add(holdsInstanced);
  const milestones = [10, 20, 30, 40, 50, 60, 70, 80];
  const lineGeo = new THREE.BoxGeometry(CLIFF_CONSTANTS.HALF_PLAY_WIDTH * 2 + 1, 0.1, 0.06);
  const lineMat = new THREE.MeshToonMaterial({
    color: 16777215,
    emissive: 3718648,
    emissiveIntensity: 0.25,
    gradientMap
  });
  const stripesInstanced = new THREE.InstancedMesh(lineGeo, lineMat, milestones.length);
  for (let i = 0; i < milestones.length; i++) {
    dummy.position.set(0, milestones[i], 0.05);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    stripesInstanced.setMatrixAt(i, dummy.matrix);
  }
  stripesInstanced.instanceMatrix.needsUpdate = true;
  stripesInstanced.matrixAutoUpdate = false;
  stripesInstanced.updateMatrix();
  scene.add(stripesInstanced);
  const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6);
  const poleMat = new THREE.MeshToonMaterial({ color: 16777215, gradientMap });
  const polesInstanced = new THREE.InstancedMesh(poleGeo, poleMat, milestones.length * 2);
  const flagGeo = new THREE.ConeGeometry(0.28, 0.72, 3);
  const flagMat = new THREE.MeshToonMaterial({ color: 16777215, gradientMap });
  const flagsInstanced = new THREE.InstancedMesh(flagGeo, flagMat, milestones.length * 2);
  flagsInstanced.frustumCulled = false;
  const flagDefs = [];
  let pfIdx = 0;
  for (let m = 0; m < milestones.length; m++) {
    const h = milestones[m];
    for (const sx of [-1, 1]) {
      dummy.position.set(sx * (CLIFF_CONSTANTS.HALF_PLAY_WIDTH + 0.9), h + 0.2, 0.3);
      dummy.rotation.set(0, 0, sx * -0.5);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      polesInstanced.setMatrixAt(pfIdx, dummy.matrix);
      const fx = sx * (CLIFF_CONSTANTS.HALF_PLAY_WIDTH + 1.25);
      const fy = h + 0.45;
      const fz = 0.35;
      const fRotZ = sx * -Math.PI * 0.5;
      flagDefs.push({ x: fx, y: fy, z: fz, rotZ: fRotZ });
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0, 0, fRotZ);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      flagsInstanced.setMatrixAt(pfIdx, dummy.matrix);
      tmpColor.setHex(h === 80 ? 16765990 : 54527);
      flagsInstanced.setColorAt(pfIdx, tmpColor);
      pfIdx++;
    }
  }
  polesInstanced.instanceMatrix.needsUpdate = true;
  polesInstanced.matrixAutoUpdate = false;
  polesInstanced.updateMatrix();
  scene.add(polesInstanced);
  flagsInstanced.instanceMatrix.needsUpdate = true;
  if (flagsInstanced.instanceColor) flagsInstanced.instanceColor.needsUpdate = true;
  flagsInstanced.matrixAutoUpdate = false;
  flagsInstanced.updateMatrix();
  scene.add(flagsInstanced);
  const summitTop = new THREE.Mesh(
    new THREE.BoxGeometry(CLIFF_CONSTANTS.WALL_WIDTH + 4.4, 0.65, wallDepth + 0.8),
    grassMat
  );
  summitTop.position.set(0, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.1, -wallDepth * 0.5);
  summitTop.receiveShadow = true;
  summitTop.matrixAutoUpdate = false;
  summitTop.updateMatrix();
  scene.add(summitTop);
  const bushGeo = new THREE.DodecahedronGeometry(0.55, 1);
  const bushesInstanced = new THREE.InstancedMesh(bushGeo, grassDarkMat, 8);
  for (let i = 0; i < 8; i++) {
    const bx = (i < 4 ? -1 : 1) * (4.6 + i % 4 * 0.65);
    const bz = -1.2 - i % 4 * 2.1;
    dummy.position.set(bx, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.55, bz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(1.2, 0.85, 1.1);
    dummy.updateMatrix();
    bushesInstanced.setMatrixAt(i, dummy.matrix);
  }
  bushesInstanced.instanceMatrix.needsUpdate = true;
  bushesInstanced.matrixAutoUpdate = false;
  bushesInstanced.updateMatrix();
  scene.add(bushesInstanced);
  const archGltf = await loader.loadAsync("assets/models/summit_arch.glb");
  const archMeshes = [];
  archGltf.scene.traverse((child) => {
    if (child.isMesh) {
      archMeshes.push(child);
    }
  });
  const mergedArchGeo = mergeMeshesToVertexColorGeometry(archMeshes, archGltf.scene);
  if (mergedArchGeo) {
    const archMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap });
    const archMesh = new THREE.Mesh(mergedArchGeo, archMat);
    archMesh.position.set(0, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.35, -0.45);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    archMesh.matrixAutoUpdate = false;
    archMesh.updateMatrix();
    scene.add(archMesh);
    for (let i = 0; i < archMeshes.length; i++) {
      archMeshes[i].geometry.dispose();
      const mat = archMeshes[i].material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    }
  } else {
    archGltf.scene.position.set(0, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.35, -0.45);
    archGltf.scene.matrixAutoUpdate = false;
    archGltf.scene.updateMatrix();
    scene.add(archGltf.scene);
  }
  const finishTape = new THREE.Mesh(
    new THREE.BoxGeometry(9, 0.24, 0.05),
    new THREE.MeshToonMaterial({ color: 16765990, emissive: 16750848, emissiveIntensity: 0.25, gradientMap })
  );
  finishTape.position.set(0, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 1.35, -0.35);
  finishTape.matrixAutoUpdate = false;
  finishTape.updateMatrix();
  scene.add(finishTape);
  const ocean = new THREE.Mesh(
    new THREE.CircleGeometry(240, 20),
    new THREE.MeshToonMaterial({ color: 959977, gradientMap })
  );
  ocean.rotation.x = -Math.PI * 0.5;
  ocean.position.set(0, -14, 0);
  ocean.matrixAutoUpdate = false;
  ocean.updateMatrix();
  scene.add(ocean);
  const islandPositions = [
    [-46, -13, 38, 26, 18],
    [52, -13, 44, 30, 22],
    [-68, -13, -32, 34, 28],
    [64, -13, -38, 36, 25],
    [8, -13, 76, 42, 20],
    [-16, -13, -84, 48, 30],
    [35, -13, -90, 38, 24]
  ];
  const islandGeo = new THREE.ConeGeometry(1, 1, 7);
  const islandMat = new THREE.MeshToonMaterial({ color: 3462041, gradientMap });
  const islandsInstanced = new THREE.InstancedMesh(islandGeo, islandMat, islandPositions.length);
  for (let i = 0; i < islandPositions.length; i++) {
    const [ix, iy, iz, ir, ih] = islandPositions[i];
    dummy.position.set(ix, iy + ih * 0.5, iz);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(ir, ih, ir);
    dummy.updateMatrix();
    islandsInstanced.setMatrixAt(i, dummy.matrix);
  }
  islandsInstanced.instanceMatrix.needsUpdate = true;
  islandsInstanced.matrixAutoUpdate = false;
  islandsInstanced.updateMatrix();
  scene.add(islandsInstanced);
  const cloudMat = new THREE.MeshToonMaterial({ color: 16777215, gradientMap });
  const cloudPuffGeo = new THREE.IcosahedronGeometry(1, 1);
  const puffOffsets = [
    [0, 0, 0, 2.2],
    [-1.9, -0.35, 0.2, 1.55],
    [1.9, -0.3, -0.1, 1.65],
    [-0.8, 0.85, -0.2, 1.45],
    [0.95, 0.75, 0.25, 1.35]
  ];
  const cloudCoords = [
    [-26, 18, 24, 1.3],
    [28, 26, 22, 1.5],
    [-34, 38, -12, 1.8],
    [34, 46, -8, 1.6],
    [-18, 54, 36, 1.4],
    [22, 62, 32, 1.7],
    [0, 58, -42, 2],
    [-44, 68, 12, 1.5],
    [46, 74, 16, 1.6],
    [-28, 82, -18, 1.8],
    [30, 88, 24, 1.7],
    [-20, 96, 34, 1.5],
    [18, 102, -28, 1.8],
    [0, 106, -44, 2]
  ];
  const clouds = cloudCoords.map(([cx, cy, cz, cs], idx) => ({
    x: cx,
    y: cy,
    z: cz,
    scale: cs,
    speed: 0.45 + idx % 4 * 0.16,
    phase: idx * 1.1
  }));
  const cloudInstanced = new THREE.InstancedMesh(
    cloudPuffGeo,
    cloudMat,
    clouds.length * puffOffsets.length
  );
  cloudInstanced.frustumCulled = false;
  scene.add(cloudInstanced);
  const updateCloudInstances = (elapsed) => {
    let idx = 0;
    for (let cIdx = 0; cIdx < clouds.length; cIdx++) {
      const c = clouds[cIdx];
      const bobY = Math.sin(elapsed * 0.7 + c.phase) * 0.35;
      for (let pIdx = 0; pIdx < puffOffsets.length; pIdx++) {
        const [px, py, pz, pr] = puffOffsets[pIdx];
        const s = pr * c.scale;
        dummy.position.set(c.x + px * c.scale, c.y + bobY + py * c.scale, c.z + pz * c.scale);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s * 1.2, s * 0.82, s * 0.95);
        dummy.updateMatrix();
        cloudInstanced.setMatrixAt(idx++, dummy.matrix);
      }
    }
    cloudInstanced.instanceMatrix.needsUpdate = true;
  };
  updateCloudInstances(0);
  let lastSunFocusY = -999;
  let envAnimAccum = 0;
  return {
    gradientMap,
    finishTape,
    findNearestHold(x, y, maxDist, out) {
      const maxDistSq = maxDist * maxDist;
      const minB = Math.max(0, Math.floor(y - maxDist));
      const maxB = Math.min(holdBucketCount - 1, Math.floor(y + maxDist));
      let bestDistSq = maxDistSq;
      let found = false;
      for (let b = minB; b <= maxB; b++) {
        const bucket = holdBuckets[b];
        for (let i = 0; i < bucket.length; i++) {
          const h = bucket[i];
          const dx = h.x - x;
          const dy = h.y - y;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            out.set(h.x, h.y, h.z);
            found = true;
          }
        }
      }
      return found;
    },
    updateSunFocus(focusY) {
      const clampedY = Math.max(0, Math.min(CLIFF_CONSTANTS.SUMMIT_HEIGHT + 2, focusY));
      if (Math.abs(clampedY - lastSunFocusY) < 0.5) return;
      lastSunFocusY = clampedY;
      sun.position.set(14, clampedY + 18, 22);
      sun.target.position.set(0, clampedY + 1.5, 0);
      sun.target.updateMatrixWorld();
    },
    update(dt, elapsed) {
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        c.x += c.speed * dt;
        if (c.x > 68) c.x = -68;
      }
      envAnimAccum += dt;
      if (envAnimAccum >= 0.032) {
        envAnimAccum = 0;
        updateCloudInstances(elapsed);
        for (let i = 0; i < flagDefs.length; i++) {
          const f = flagDefs[i];
          dummy.position.set(f.x, f.y, f.z);
          dummy.rotation.set(0, Math.sin(elapsed * 5.2 + i) * 0.25, f.rotZ);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          flagsInstanced.setMatrixAt(i, dummy.matrix);
        }
        flagsInstanced.instanceMatrix.needsUpdate = true;
      }
    }
  };
}

// src/climber.ts
var MAX_CUSTOM_TEXTURE_DIM = 1024;
var HIGH_POLY_SHADOW_THRESHOLD = 15e3;
function createSoftShadowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const half = size * 0.5;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, "rgba(15, 23, 42, 0.74)");
    grad.addColorStop(0.45, "rgba(15, 23, 42, 0.42)");
    grad.addColorStop(0.78, "rgba(15, 23, 42, 0.12)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE2.CanvasTexture(canvas);
  tex.colorSpace = THREE2.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
var TARGET_AVATAR_HEIGHT = 1.62;
var DEFAULT_AVATAR_NAME = "\u30C7\u30D5\u30A9\u30EB\u30C8";
var FINGER_BONE_KEYS = [
  "leftThumbProximal",
  "leftThumbIntermediate",
  "leftThumbDistal",
  "leftIndexProximal",
  "leftIndexIntermediate",
  "leftIndexDistal",
  "leftMiddleProximal",
  "leftMiddleIntermediate",
  "leftMiddleDistal",
  "leftRingProximal",
  "leftRingIntermediate",
  "leftRingDistal",
  "leftLittleProximal",
  "leftLittleIntermediate",
  "leftLittleDistal",
  "rightThumbProximal",
  "rightThumbIntermediate",
  "rightThumbDistal",
  "rightIndexProximal",
  "rightIndexIntermediate",
  "rightIndexDistal",
  "rightMiddleProximal",
  "rightMiddleIntermediate",
  "rightMiddleDistal",
  "rightRingProximal",
  "rightRingIntermediate",
  "rightRingDistal",
  "rightLittleProximal",
  "rightLittleIntermediate",
  "rightLittleDistal"
];
var FINGER_KEY_SET = new Set(FINGER_BONE_KEYS);
var VRM1_FINGER_ALIAS = {
  leftThumbMetacarpal: "leftThumbProximal",
  rightThumbMetacarpal: "rightThumbProximal"
};
var FALLBACK_BONE_PATTERNS = {
  hips: [/^hips$/i, /j_bip_c_hips/i, /pelvis/i, /mixamorig.*hips/i],
  spine: [/^spine$/i, /j_bip_c_spine/i, /mixamorig.*spine/i],
  chest: [/^chest$/i, /upperchest/i, /j_bip_c_chest/i, /j_bip_c_upperchest/i, /mixamorig.*spine2/i],
  neck: [/^neck$/i, /j_bip_c_neck/i, /mixamorig.*neck/i],
  head: [/^head$/i, /j_bip_c_head/i, /mixamorig.*head/i],
  leftUpperArm: [/leftupperarm/i, /j_bip_l_upperarm/i, /left.*arm$/i, /upperarm.*l$/i, /mixamorig.*leftarm/i],
  leftLowerArm: [/leftlowerarm/i, /j_bip_l_lowerarm/i, /left.*forearm/i, /lowerarm.*l$/i, /mixamorig.*leftforearm/i],
  leftHand: [/^lefthand$/i, /j_bip_l_hand/i, /hand.*l$/i, /mixamorig.*lefthand$/i],
  rightUpperArm: [/rightupperarm/i, /j_bip_r_upperarm/i, /right.*arm$/i, /upperarm.*r$/i, /mixamorig.*rightarm/i],
  rightLowerArm: [/rightlowerarm/i, /j_bip_r_lowerarm/i, /right.*forearm/i, /lowerarm.*r$/i, /mixamorig.*rightforearm/i],
  rightHand: [/^righthand$/i, /j_bip_r_hand/i, /hand.*r$/i, /mixamorig.*righthand$/i],
  leftUpperLeg: [/leftupperleg/i, /j_bip_l_upperleg/i, /left.*thigh/i, /upperleg.*l$/i, /mixamorig.*leftupleg/i],
  leftLowerLeg: [/leftlowerleg/i, /j_bip_l_lowerleg/i, /left.*shin/i, /left.*leg$/i, /lowerleg.*l$/i, /mixamorig.*leftleg/i],
  rightUpperLeg: [/rightupperleg/i, /j_bip_r_upperleg/i, /right.*thigh/i, /upperleg.*r$/i, /mixamorig.*rightupleg/i],
  rightLowerLeg: [/rightlowerleg/i, /j_bip_r_lowerleg/i, /right.*shin/i, /right.*leg$/i, /lowerleg.*r$/i, /mixamorig.*rightleg/i]
};
var ClimbContactPuffs = class {
  mesh;
  particles = [];
  dummy = new THREE2.Object3D();
  cursor = 0;
  activeCount = 0;
  constructor(maxCount = 24) {
    const geo = new THREE2.IcosahedronGeometry(0.048, 0);
    const mat = new THREE2.MeshBasicMaterial({
      color: 16317180,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    this.mesh = new THREE2.InstancedMesh(geo, mat, maxCount);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    for (let i = 0; i < maxCount; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.3,
        size: 1
      });
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  addToScene(scene) {
    scene.add(this.mesh);
  }
  spawn(x, y, z) {
    const count = 4;
    for (let k = 0; k < count; k++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % this.particles.length;
      if (!p.active) this.activeCount++;
      const angle = k / count * Math.PI * 2 + (Math.random() - 0.5) * 0.7;
      const speed = 0.28 + Math.random() * 0.26;
      p.active = true;
      p.x = x + Math.cos(angle) * 0.03;
      p.y = y + Math.sin(angle) * 0.03;
      p.z = z + 0.02;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed * 0.75 + 0.12;
      p.vz = 0.22 + Math.random() * 0.16;
      p.age = 0;
      p.life = 0.24 + Math.random() * 0.14;
      p.size = 0.75 + Math.random() * 0.55;
    }
    this.mesh.visible = true;
  }
  clear() {
    if (this.activeCount === 0) return;
    this.activeCount = 0;
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = false;
  }
  update(dt) {
    if (this.activeCount === 0) return;
    let remaining = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      remaining++;
      const t = p.age / p.life;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      p.vz *= 0.92;
      const s = p.size * (0.45 + t * 0.85) * (1 - t);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(t * 2.5, t * 1.8, 0);
      this.dummy.scale.setScalar(Math.max(1e-3, s));
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.activeCount = remaining;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = remaining > 0;
  }
};
function disposeTextureResource(tex, disposedTex) {
  if (disposedTex.has(tex) || tex.userData?.sharedToon) return;
  disposedTex.add(tex);
  const img = tex.image;
  if (img) {
    if (typeof img.close === "function") {
      try {
        img.close();
      } catch {
      }
    } else if (typeof HTMLCanvasElement !== "undefined" && img instanceof HTMLCanvasElement) {
      img.width = 0;
      img.height = 0;
    }
  }
  tex.dispose();
}
function disposeObjectTree(root) {
  const disposedTex = /* @__PURE__ */ new Set();
  const disposedGeo = /* @__PURE__ */ new Set();
  const disposedMat = /* @__PURE__ */ new Set();
  root.traverse((obj) => {
    const skinned = obj;
    if (skinned.isSkinnedMesh && skinned.skeleton) {
      skinned.skeleton.dispose();
    }
    const mesh = obj;
    if (mesh.isMesh) {
      if (mesh.geometry && !disposedGeo.has(mesh.geometry)) {
        disposedGeo.add(mesh.geometry);
        mesh.geometry.dispose();
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m || disposedMat.has(m)) continue;
        disposedMat.add(m);
        const anyMat = m;
        for (const key of Object.keys(anyMat)) {
          const val = anyMat[key];
          if (val && typeof val === "object" && val.isTexture) {
            disposeTextureResource(val, disposedTex);
          }
        }
        m.dispose();
      }
    }
  });
  root.clear();
}
function optimizeCustomTextures(root) {
  const seen = /* @__PURE__ */ new Set();
  root.traverse((obj) => {
    const mesh = obj;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      const anyMat = m;
      for (const key of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "alphaMap"]) {
        const tex = anyMat[key];
        if (!tex || seen.has(tex) || tex.userData?.sharedToon) continue;
        seen.add(tex);
        tex.minFilter = THREE2.LinearMipmapNearestFilter;
        const img = tex.image;
        if (!img || typeof document === "undefined") continue;
        const w = img.width || img.naturalWidth || 0;
        const h = img.height || img.naturalHeight || 0;
        if (w > MAX_CUSTOM_TEXTURE_DIM || h > MAX_CUSTOM_TEXTURE_DIM) {
          const scale = MAX_CUSTOM_TEXTURE_DIM / Math.max(w, h);
          const nw = Math.max(1, Math.round(w * scale));
          const nh = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement("canvas");
          canvas.width = nw;
          canvas.height = nh;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, nw, nh);
            if (typeof img.close === "function") {
              try {
                img.close();
              } catch {
              }
            }
            tex.image = canvas;
            tex.needsUpdate = true;
          }
        }
      }
    }
  });
}
var ClimberRig = class {
  group = new THREE2.Group();
  avatarName = DEFAULT_AVATAR_NAME;
  isCustomAvatar = false;
  bodyPivot = new THREE2.Group();
  contactPuffs = new ClimbContactPuffs(24);
  holdLookup = null;
  activeRoot = null;
  defaultRoot = null;
  customRoot = null;
  blobShadow;
  blobShadowMat;
  useBlobShadow = false;
  isBlinkVisible = true;
  lastAnimMode = "title";
  defaultJoints = {};
  identityQuat = new THREE2.Quaternion();
  vrmBones = {};
  vrmFingers = [];
  vrmHandBasis = {
    left: null,
    right: null
  };
  hasVrmBones = false;
  vrmIs10 = false;
  // VRM 0.0 faces -Z in glTF space (vrmIs10=false), VRM 1.0 / glTF 2.0 face +Z (vrmIs10=true)
  defaultFlashEntries = [];
  activeFlashEntries = [];
  lastFlashAmount = 0;
  climbPhase = 0;
  summitTime = 0;
  overheadLookBlend = 0;
  reachActivityBlend = 0;
  prevLeftPlanted = true;
  prevRightPlanted = true;
  leftHandWorld = new THREE2.Vector3();
  rightHandWorld = new THREE2.Vector3();
  // Pre-allocated math temporaries (zero per-frame allocations)
  _hitColor = new THREE2.Color(16731501);
  _tmpEuler = new THREE2.Euler(0, 0, 0, "XYZ");
  _tmpQuat = new THREE2.Quaternion();
  _tmpBox = new THREE2.Box3();
  _tmpSize = new THREE2.Vector3();
  _tmpCenter = new THREE2.Vector3();
  // IK & hand orientation scratch math
  _ikS = new THREE2.Vector3();
  _ikE = new THREE2.Vector3();
  _ikH = new THREE2.Vector3();
  _ikURest = new THREE2.Vector3();
  _ikVRest = new THREE2.Vector3();
  _ikToTarget = new THREE2.Vector3();
  _ikDir = new THREE2.Vector3();
  _ikBend = new THREE2.Vector3();
  _ikUDes = new THREE2.Vector3();
  _ikETarget = new THREE2.Vector3();
  _ikHTarget = new THREE2.Vector3();
  _ikVDes = new THREE2.Vector3();
  _ikVCurr = new THREE2.Vector3();
  _ikECurr = new THREE2.Vector3();
  _ikHCurr = new THREE2.Vector3();
  _ikQParent = new THREE2.Quaternion();
  _ikQParentInv = new THREE2.Quaternion();
  _ikQUpperRest = new THREE2.Quaternion();
  _ikQUpperTarget = new THREE2.Quaternion();
  _ikQUpperTargetInv = new THREE2.Quaternion();
  _ikQLowerCurr = new THREE2.Quaternion();
  _ikQLowerTarget = new THREE2.Quaternion();
  _ikQSwing = new THREE2.Quaternion();
  _ikTargetL = new THREE2.Vector3();
  _ikTargetR = new THREE2.Vector3();
  _ikPoleL = new THREE2.Vector3();
  _ikPoleR = new THREE2.Vector3();
  _ikHoldPos = new THREE2.Vector3();
  _ikShoulderL = new THREE2.Vector3();
  _ikShoulderR = new THREE2.Vector3();
  _handFWorld = new THREE2.Vector3();
  _handPWorld = new THREE2.Vector3();
  _handSWorld = new THREE2.Vector3();
  _handMatW = new THREE2.Matrix4();
  _handMatL = new THREE2.Matrix4();
  _handMatR = new THREE2.Matrix4();
  _handQTarget = new THREE2.Quaternion();
  _handQParentInv = new THREE2.Quaternion();
  _fingerQ = new THREE2.Quaternion();
  _summitState = {
    jumpHeight: 0,
    airFactor: 0,
    crouchFactor: 0,
    squashX: 1,
    squashY: 1,
    spinY: 0
  };
  constructor() {
    this.group.add(this.bodyPivot);
    const blobGeo = new THREE2.PlaneGeometry(1, 1);
    this.blobShadowMat = new THREE2.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    this.blobShadow = new THREE2.Mesh(blobGeo, this.blobShadowMat);
    this.blobShadow.visible = false;
    this.group.add(this.blobShadow);
  }
  attachEffects(scene, holdLookup) {
    this.contactPuffs.addToScene(scene);
    this.holdLookup = holdLookup;
  }
  clearEffects() {
    this.contactPuffs.clear();
  }
  getHandWorldPositions() {
    return { left: this.leftHandWorld, right: this.rightHandWorld };
  }
  async load(loader, gradientMap) {
    const gltf = await loader.loadAsync("assets/models/climber.glb");
    const root = gltf.scene;
    const sharedClimberMat = new THREE2.MeshToonMaterial({
      color: 16777215,
      vertexColors: true,
      gradientMap
    });
    const jointNames = [
      "Pelvis",
      "Torso",
      "Head",
      "Ponytail",
      "LeftUpperArm",
      "LeftForearm",
      "RightUpperArm",
      "RightForearm",
      "LeftThigh",
      "LeftShin",
      "RightThigh",
      "RightShin"
    ];
    let leftHandPivot;
    let rightHandPivot;
    root.updateMatrixWorld(true);
    for (let jIdx = 0; jIdx < jointNames.length; jIdx++) {
      const joint = root.getObjectByName(jointNames[jIdx]);
      if (!joint) continue;
      const directMeshes = [];
      let separatedHandMesh = null;
      for (let c = 0; c < joint.children.length; c++) {
        const child = joint.children[c];
        if (!child.isMesh) continue;
        if (child.name === "LeftHand" || child.name === "RightHand") {
          separatedHandMesh = child;
        } else {
          directMeshes.push(child);
        }
      }
      if (directMeshes.length > 0) {
        const mergedGeo = mergeMeshesToVertexColorGeometry(directMeshes, joint);
        if (mergedGeo) {
          const mergedMesh = new THREE2.Mesh(mergedGeo, sharedClimberMat);
          mergedMesh.name = `${jointNames[jIdx]}_Merged`;
          mergedMesh.castShadow = true;
          mergedMesh.receiveShadow = false;
          joint.add(mergedMesh);
          for (let k = 0; k < directMeshes.length; k++) {
            const old = directMeshes[k];
            joint.remove(old);
            old.geometry.dispose();
            const m = old.material;
            if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
            else m?.dispose();
          }
        }
      }
      if (separatedHandMesh) {
        const pivot = new THREE2.Group();
        pivot.name = `${separatedHandMesh.name}Pivot`;
        pivot.position.set(0, -0.2, 0);
        joint.add(pivot);
        pivot.updateMatrixWorld(true);
        const handGeo = mergeMeshesToVertexColorGeometry([separatedHandMesh], pivot);
        if (handGeo) {
          const handMerged = new THREE2.Mesh(handGeo, sharedClimberMat);
          handMerged.name = `${separatedHandMesh.name}_Merged`;
          handMerged.castShadow = true;
          handMerged.receiveShadow = false;
          pivot.add(handMerged);
        }
        joint.remove(separatedHandMesh);
        separatedHandMesh.geometry.dispose();
        const hm = separatedHandMesh.material;
        if (Array.isArray(hm)) hm.forEach((mm) => mm.dispose());
        else hm?.dispose();
        if (separatedHandMesh.name === "LeftHand") leftHandPivot = pivot;
        else rightHandPivot = pivot;
      }
    }
    this.defaultFlashEntries = [{ mat: sharedClimberMat, origColor: sharedClimberMat.color.clone() }];
    this._tmpBox.setFromObject(root);
    root.position.y -= this._tmpBox.min.y;
    this.defaultRoot = root;
    this.defaultJoints = {
      pelvis: root.getObjectByName("Pelvis"),
      torso: root.getObjectByName("Torso"),
      head: root.getObjectByName("Head"),
      ponytail: root.getObjectByName("Ponytail"),
      leftUpperArm: root.getObjectByName("LeftUpperArm"),
      leftForearm: root.getObjectByName("LeftForearm"),
      leftHand: leftHandPivot,
      rightUpperArm: root.getObjectByName("RightUpperArm"),
      rightForearm: root.getObjectByName("RightForearm"),
      rightHand: rightHandPivot,
      leftThigh: root.getObjectByName("LeftThigh"),
      leftShin: root.getObjectByName("LeftShin"),
      rightThigh: root.getObjectByName("RightThigh"),
      rightShin: root.getObjectByName("RightShin")
    };
    this.activateDefaultModel();
  }
  activateDefaultModel() {
    if (this.activeRoot) {
      this.bodyPivot.remove(this.activeRoot);
    }
    this.activeRoot = this.defaultRoot;
    this.activeFlashEntries = this.defaultFlashEntries;
    this.isCustomAvatar = false;
    this.avatarName = DEFAULT_AVATAR_NAME;
    this.useBlobShadow = false;
    this.blobShadow.visible = false;
    this.lastFlashAmount = -1;
    this.setHitFlash(0);
    if (this.activeRoot) {
      this.activeRoot.position.set(0, this.activeRoot.position.y, 0);
      this.activeRoot.scale.set(1, 1, 1);
      this.activeRoot.visible = this.isBlinkVisible;
      this.bodyPivot.add(this.activeRoot);
    }
  }
  resetToDefault() {
    if (this.customRoot) {
      this.bodyPivot.remove(this.customRoot);
      disposeObjectTree(this.customRoot);
      this.customRoot = null;
    }
    this.vrmBones = {};
    this.vrmFingers = [];
    this.vrmHandBasis = { left: null, right: null };
    this.hasVrmBones = false;
    this.activateDefaultModel();
  }
  calibrateVrmHandsAndFingers(wrapper, mapped, fingerNodes) {
    wrapper.updateMatrixWorld(true);
    const invQ = new THREE2.Quaternion();
    const worldQ = new THREE2.Quaternion();
    const pA = new THREE2.Vector3();
    const pB = new THREE2.Vector3();
    const buildHandBasis = (side) => {
      const handBone = mapped[side === "left" ? "leftHand" : "rightHand"];
      if (!handBone) return null;
      handBone.node.getWorldQuaternion(worldQ);
      invQ.copy(worldQ).invert();
      const midProx = fingerNodes[side === "left" ? "leftMiddleProximal" : "rightMiddleProximal"];
      const fingerWorld = new THREE2.Vector3(side === "left" ? -1 : 1, 0, 0);
      if (midProx) {
        handBone.node.getWorldPosition(pA);
        midProx.getWorldPosition(pB);
        pB.sub(pA);
        if (pB.lengthSq() > 1e-6) {
          fingerWorld.copy(pB).normalize();
        }
      }
      const palmWorld = new THREE2.Vector3(0, -1, 0);
      const fingerDir = fingerWorld.clone().applyQuaternion(invQ).normalize();
      const palmDir = palmWorld.clone().applyQuaternion(invQ);
      palmDir.addScaledVector(fingerDir, -palmDir.dot(fingerDir));
      if (palmDir.lengthSq() < 1e-6) {
        palmDir.set(0, -1, 0);
      } else {
        palmDir.normalize();
      }
      const sideDir = new THREE2.Vector3().crossVectors(fingerDir, palmDir).normalize();
      return { fingerDir, palmDir, sideDir };
    };
    const handBasis = {
      left: buildHandBasis("left"),
      right: buildHandBasis("right")
    };
    const fingers = [];
    const leftCurlWrapper = new THREE2.Vector3(0, 0, 1);
    const rightCurlWrapper = new THREE2.Vector3(0, 0, -1);
    const leftThumbCurlWrapper = new THREE2.Vector3(0, 0.65, 0.76).normalize();
    const rightThumbCurlWrapper = new THREE2.Vector3(0, -0.65, -0.76).normalize();
    for (let i = 0; i < FINGER_BONE_KEYS.length; i++) {
      const key = FINGER_BONE_KEYS[i];
      const node = fingerNodes[key];
      if (!node) continue;
      const side = key.startsWith("left") ? "left" : "right";
      const isThumb = key.includes("Thumb");
      const segment = key.endsWith("Proximal") ? 0 : key.endsWith("Intermediate") ? 1 : 2;
      node.getWorldQuaternion(worldQ);
      invQ.copy(worldQ).invert();
      const wrapperAxis = isThumb ? side === "left" ? leftThumbCurlWrapper : rightThumbCurlWrapper : side === "left" ? leftCurlWrapper : rightCurlWrapper;
      const localCurlAxis = wrapperAxis.clone().applyQuaternion(invQ).normalize();
      fingers.push({
        key,
        node,
        restQuat: node.quaternion.clone(),
        side,
        isThumb,
        segment,
        localCurlAxis
      });
    }
    return { fingers, handBasis };
  }
  finalizeCustomAvatar(inner, mapped, fingerNodes, displayName, facesPositiveZ) {
    optimizeCustomTextures(inner);
    let totalTris = 0;
    inner.traverse((obj) => {
      const mesh = obj;
      if (!mesh.isMesh || !mesh.geometry) return;
      const idx = mesh.geometry.index;
      const pos = mesh.geometry.getAttribute("position");
      if (idx) totalTris += idx.count / 3;
      else if (pos) totalTris += pos.count / 3;
    });
    const useRealtimeShadow = totalTris <= HIGH_POLY_SHADOW_THRESHOLD;
    const wrapper = new THREE2.Group();
    inner.rotation.y = facesPositiveZ ? Math.PI : 0;
    wrapper.add(inner);
    const flashEntries = [];
    const seenMats = /* @__PURE__ */ new Set();
    inner.traverse((obj) => {
      const mesh = obj;
      if (mesh.isMesh) {
        if (obj.isSkinnedMesh) {
          mesh.frustumCulled = false;
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        let isOpaque = true;
        for (const m of mats) {
          if (!m) continue;
          if (m.transparent && m.opacity < 0.85) isOpaque = false;
          if (!seenMats.has(m)) {
            seenMats.add(m);
            const colored = m;
            if (colored.color) {
              flashEntries.push({ mat: colored, origColor: colored.color.clone() });
            }
          }
        }
        mesh.castShadow = useRealtimeShadow && isOpaque;
        mesh.receiveShadow = false;
      }
    });
    wrapper.updateMatrixWorld(true);
    this._tmpBox.setFromObject(inner);
    this._tmpBox.getSize(this._tmpSize);
    this._tmpBox.getCenter(this._tmpCenter);
    let measuredHeight = this._tmpSize.y;
    if (!Number.isFinite(measuredHeight) || measuredHeight < 0.05) {
      measuredHeight = TARGET_AVATAR_HEIGHT;
    }
    const scale = THREE2.MathUtils.clamp(TARGET_AVATAR_HEIGHT / measuredHeight, 0.01, 25);
    inner.scale.setScalar(scale);
    wrapper.updateMatrixWorld(true);
    this._tmpBox.setFromObject(inner);
    this._tmpBox.getCenter(this._tmpCenter);
    inner.position.x -= this._tmpCenter.x;
    inner.position.z -= this._tmpCenter.z;
    inner.position.y -= this._tmpBox.min.y;
    const { fingers, handBasis } = this.calibrateVrmHandsAndFingers(wrapper, mapped, fingerNodes);
    if (this.customRoot) {
      this.bodyPivot.remove(this.customRoot);
      disposeObjectTree(this.customRoot);
      this.customRoot = null;
    }
    if (this.activeRoot) {
      this.bodyPivot.remove(this.activeRoot);
    }
    this.customRoot = wrapper;
    this.activeRoot = wrapper;
    this.activeFlashEntries = flashEntries;
    this.vrmBones = mapped;
    this.vrmFingers = fingers;
    this.vrmHandBasis = handBasis;
    this.hasVrmBones = Object.keys(mapped).length >= 3;
    this.vrmIs10 = facesPositiveZ;
    this.isCustomAvatar = true;
    this.avatarName = displayName;
    this.useBlobShadow = !useRealtimeShadow;
    this.lastFlashAmount = -1;
    this.setHitFlash(0);
    wrapper.visible = this.isBlinkVisible;
    this.bodyPivot.add(wrapper);
    this.updateBlobShadow(this.lastAnimMode, 0, 0);
    return { name: displayName, boneCount: Object.keys(mapped).length + fingers.length };
  }
  async loadVrmFromBuffer(buffer, fileName) {
    const loader = new GLTFLoader();
    const gltf = await new Promise((resolve, reject) => {
      loader.parse(buffer, "", resolve, (err) => reject(err));
    });
    const parserJson = gltf.parser.json;
    const vrm0 = parserJson?.extensions?.VRM;
    const vrm1 = parserJson?.extensions?.VRMC_vrm;
    const isVrm0 = Boolean(vrm0 && !vrm1);
    const isVrm10 = !isVrm0;
    const cleanFileName = fileName.replace(/\.(vrm|glb)$/i, "").trim();
    const displayName = vrm0?.meta?.title && vrm0.meta.title.trim() || vrm1?.meta?.name && vrm1.meta.name.trim() || cleanFileName || "\u30AB\u30B9\u30BF\u30E0\u30A2\u30D0\u30BF\u30FC";
    const mapped = {};
    const fingerNodes = {};
    const wantedKeys = /* @__PURE__ */ new Set([
      "hips",
      "spine",
      "chest",
      "neck",
      "head",
      "leftUpperArm",
      "leftLowerArm",
      "leftHand",
      "rightUpperArm",
      "rightLowerArm",
      "rightHand",
      "leftUpperLeg",
      "leftLowerLeg",
      "rightUpperLeg",
      "rightLowerLeg"
    ]);
    const registerBone = (key, node) => {
      if (!node || mapped[key]) return;
      mapped[key] = {
        node,
        restQuat: node.quaternion.clone(),
        restPosY: node.position.y
      };
    };
    const registerAnyHumanBone = (rawKey, node) => {
      if (!node) return;
      if (wantedKeys.has(rawKey)) {
        registerBone(rawKey, node);
        return;
      }
      const fingerKey = VRM1_FINGER_ALIAS[rawKey] ?? rawKey;
      if (FINGER_KEY_SET.has(fingerKey) && !fingerNodes[fingerKey]) {
        fingerNodes[fingerKey] = node;
      }
    };
    if (vrm0?.humanoid?.humanBones && Array.isArray(vrm0.humanoid.humanBones)) {
      for (const hb of vrm0.humanoid.humanBones) {
        if (typeof hb.node !== "number") continue;
        const rawKey = hb.bone;
        if (!wantedKeys.has(rawKey) && !FINGER_KEY_SET.has(rawKey)) continue;
        try {
          const node = await gltf.parser.getDependency("node", hb.node);
          registerAnyHumanBone(rawKey, node);
        } catch {
        }
      }
    } else if (vrm1?.humanoid?.humanBones) {
      for (const [boneName, info] of Object.entries(vrm1.humanoid.humanBones)) {
        if (typeof info?.node !== "number") continue;
        const aliased = VRM1_FINGER_ALIAS[boneName] ?? boneName;
        if (!wantedKeys.has(boneName) && !FINGER_KEY_SET.has(aliased)) continue;
        try {
          const node = await gltf.parser.getDependency("node", info.node);
          registerAnyHumanBone(boneName, node);
        } catch {
        }
      }
    }
    if (Object.keys(mapped).length < 4) {
      gltf.scene.traverse((obj) => {
        if (!obj.name) return;
        for (const key of wantedKeys) {
          if (mapped[key]) continue;
          const patterns = FALLBACK_BONE_PATTERNS[key];
          for (let i = 0; i < patterns.length; i++) {
            if (patterns[i].test(obj.name)) {
              registerBone(key, obj);
              break;
            }
          }
        }
      });
    }
    return this.finalizeCustomAvatar(gltf.scene, mapped, fingerNodes, displayName, isVrm10);
  }
  resetPoseRotation(rotY, mode) {
    this.group.rotation.set(0, 0, 0);
    this.bodyPivot.rotation.set(0, rotY, 0);
    this.bodyPivot.position.set(0, 0, mode === "climbing" || mode === "hit" ? this.isCustomAvatar ? -0.09 : -0.1 : 0);
    if (mode) {
      this.lastAnimMode = mode;
      this.updateBlobShadow(mode, 0, 0);
    }
  }
  resetSummitAnim() {
    this.summitTime = 0;
    this.lastAnimMode = "summit";
    if (this.activeRoot) {
      this.activeRoot.position.y = this.isCustomAvatar ? 0 : this.activeRoot.position.y;
      this.activeRoot.scale.set(1, 1, 1);
    }
    this.updateBlobShadow("summit", 0, 0);
  }
  setHitFlash(flashAmount) {
    if (Math.abs(flashAmount - this.lastFlashAmount) < 1e-3) return;
    this.lastFlashAmount = flashAmount;
    for (let i = 0; i < this.activeFlashEntries.length; i++) {
      const entry = this.activeFlashEntries[i];
      if (entry.mat.color) {
        entry.mat.color.copy(entry.origColor).lerp(this._hitColor, flashAmount);
      }
    }
  }
  setBlinkVisible(visible) {
    this.isBlinkVisible = visible;
    if (this.activeRoot) {
      this.activeRoot.visible = visible;
    }
    if (this.useBlobShadow) {
      this.blobShadow.visible = visible && this.lastAnimMode !== "falling";
    }
  }
  updateBlobShadow(mode, jumpHeight, airFactor) {
    if (!this.useBlobShadow || !this.isBlinkVisible || mode === "falling") {
      this.blobShadow.visible = false;
      return;
    }
    this.blobShadow.visible = true;
    if (mode === "title") {
      this.blobShadow.rotation.set(-Math.PI * 0.5, 0, 0);
      this.blobShadow.position.set(-0.14, -0.018, -0.18);
      this.blobShadow.scale.set(1.15, 0.95, 1);
      this.blobShadowMat.opacity = 0.72;
      return;
    }
    if (mode === "summit") {
      const scaleShrink = 1 - airFactor * 0.24;
      this.blobShadow.rotation.set(-Math.PI * 0.5, 0, 0);
      this.blobShadow.position.set(
        -0.12 - jumpHeight * 0.35,
        0.016,
        -0.16 - jumpHeight * 0.45
      );
      this.blobShadow.scale.set(1.12 * scaleShrink, 0.92 * scaleShrink, 1);
      this.blobShadowMat.opacity = 0.72 * (1 - airFactor * 0.38);
      return;
    }
    const wallLocalZ = CLIFF_CONSTANTS.CLIFF_Z - CLIFF_CONSTANTS.PLAYER_Z + 0.025;
    this.blobShadow.rotation.set(0, 0, 0);
    this.blobShadow.position.set(-0.26, 0.52, wallLocalZ);
    this.blobShadow.scale.set(0.92, 1.48, 1);
    this.blobShadowMat.opacity = 0.52;
  }
  setVrmBoneDelta(key, rx, ry, rz) {
    const b = this.vrmBones[key];
    if (!b) return;
    this._tmpEuler.set(rx, ry, rz, "XYZ");
    this._tmpQuat.setFromEuler(this._tmpEuler);
    b.node.quaternion.copy(b.restQuat).multiply(this._tmpQuat);
  }
  computeSummitJumpState() {
    const cycleRate = 1.22;
    const totalCycles = this.summitTime * cycleRate;
    const cycleIndex = Math.floor(totalCycles);
    const phase = totalCycles - cycleIndex;
    let jumpHeight = 0;
    let airFactor = 0;
    let crouchFactor = 0;
    let squashX = 1;
    let squashY = 1;
    let spinY = 0;
    if (phase < 0.16) {
      const t = phase / 0.16;
      crouchFactor = Math.sin(t * Math.PI);
      squashX = 1 + crouchFactor * 0.08;
      squashY = 1 - crouchFactor * 0.1;
    } else if (phase < 0.84) {
      const t = (phase - 0.16) / 0.68;
      const parabola = 4 * t * (1 - t);
      jumpHeight = parabola * 0.85;
      airFactor = parabola;
      const stretch = Math.sin(t * Math.PI) * 0.06;
      squashX = 1 - stretch * 0.6;
      squashY = 1 + stretch;
      if (cycleIndex % 2 === 1) {
        const smoothT = t * t * (3 - 2 * t);
        spinY = smoothT * Math.PI * 2;
      }
    } else {
      const t = (phase - 0.84) / 0.16;
      const impact = Math.sin(t * Math.PI);
      crouchFactor = impact * 0.75;
      squashX = 1 + impact * 0.09;
      squashY = 1 - impact * 0.1;
    }
    const st = this._summitState;
    st.jumpHeight = jumpHeight;
    st.airFactor = airFactor;
    st.crouchFactor = crouchFactor;
    st.squashX = squashX;
    st.squashY = squashY;
    st.spinY = spinY;
    return st;
  }
  solveTwoBoneArmIK(upperNode, upperRestQuat, lowerNode, lowerRestQuat, endNode, targetWorld, poleWorldDir, outHandWorld) {
    const parent = upperNode.parent;
    if (!parent) return;
    upperNode.quaternion.copy(upperRestQuat);
    lowerNode.quaternion.copy(lowerRestQuat);
    upperNode.updateMatrixWorld(true);
    upperNode.getWorldPosition(this._ikS);
    lowerNode.getWorldPosition(this._ikE);
    const L1 = this._ikS.distanceTo(this._ikE);
    if (L1 < 0.01) return;
    this._ikURest.subVectors(this._ikE, this._ikS).multiplyScalar(1 / L1);
    if (endNode) {
      endNode.getWorldPosition(this._ikH);
    } else {
      this._ikH.copy(this._ikE).addScaledVector(this._ikURest, L1 * 0.92);
    }
    const L2 = this._ikE.distanceTo(this._ikH);
    if (L2 < 0.01) return;
    this._ikVRest.subVectors(this._ikH, this._ikE).multiplyScalar(1 / L2);
    this._ikToTarget.subVectors(targetWorld, this._ikS);
    const rawDist = this._ikToTarget.length();
    const minDist = Math.abs(L1 - L2) + 0.03;
    const maxDist = (L1 + L2) * 0.985;
    const dist = THREE2.MathUtils.clamp(rawDist, minDist, maxDist);
    if (rawDist > 1e-5) {
      this._ikDir.copy(this._ikToTarget).multiplyScalar(1 / rawDist);
    } else {
      this._ikDir.copy(this._ikURest);
    }
    const cosA = THREE2.MathUtils.clamp(
      (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist),
      -1,
      1
    );
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    this._ikBend.copy(poleWorldDir).addScaledVector(this._ikDir, -poleWorldDir.dot(this._ikDir));
    if (this._ikBend.lengthSq() < 1e-5) {
      this._ikBend.set(0, -1, 0).addScaledVector(this._ikDir, this._ikDir.y);
      if (this._ikBend.lengthSq() < 1e-5) {
        this._ikBend.set(0, 0, 1);
      }
    }
    this._ikBend.normalize();
    this._ikUDes.copy(this._ikDir).multiplyScalar(cosA).addScaledVector(this._ikBend, sinA).normalize();
    this._ikETarget.copy(this._ikS).addScaledVector(this._ikUDes, L1);
    this._ikHTarget.copy(this._ikS).addScaledVector(this._ikDir, dist);
    this._ikVDes.subVectors(this._ikHTarget, this._ikETarget).normalize();
    parent.getWorldQuaternion(this._ikQParent);
    this._ikQParentInv.copy(this._ikQParent).invert();
    upperNode.getWorldQuaternion(this._ikQUpperRest);
    this._ikQSwing.setFromUnitVectors(this._ikURest, this._ikUDes);
    this._ikQUpperTarget.copy(this._ikQSwing).multiply(this._ikQUpperRest);
    upperNode.quaternion.copy(this._ikQParentInv).multiply(this._ikQUpperTarget);
    upperNode.updateMatrixWorld(true);
    lowerNode.getWorldPosition(this._ikECurr);
    if (endNode) {
      endNode.getWorldPosition(this._ikHCurr);
      this._ikVCurr.subVectors(this._ikHCurr, this._ikECurr).normalize();
    } else {
      this._ikVCurr.copy(this._ikVRest).applyQuaternion(this._ikQSwing).normalize();
    }
    lowerNode.getWorldQuaternion(this._ikQLowerCurr);
    this._ikQSwing.setFromUnitVectors(this._ikVCurr, this._ikVDes);
    this._ikQLowerTarget.copy(this._ikQSwing).multiply(this._ikQLowerCurr);
    this._ikQUpperTargetInv.copy(this._ikQUpperTarget).invert();
    lowerNode.quaternion.copy(this._ikQUpperTargetInv).multiply(this._ikQLowerTarget);
    lowerNode.updateMatrixWorld(true);
    if (endNode) {
      endNode.getWorldPosition(outHandWorld);
    } else {
      outHandWorld.copy(this._ikHTarget);
    }
  }
  computeHandCycleTarget(side, phaseOffset, shoulderWorld, armReach, vx, outTarget) {
    const TWO_PI = Math.PI * 2;
    const raw = this.climbPhase + phaseOffset;
    const t = (raw % TWO_PI + TWO_PI) % TWO_PI;
    const sideSign = side === "left" ? -1 : 1;
    const reachBlend = this.reachActivityBlend;
    let planted;
    let heightFactor;
    let liftZ;
    let outwardArc;
    let grip;
    if (t < Math.PI) {
      const u = t / Math.PI;
      planted = true;
      heightFactor = 1 - u;
      liftZ = 0;
      outwardArc = 0;
      grip = 1;
    } else {
      const u = (t - Math.PI) / Math.PI;
      const smoothU = u * u * (3 - 2 * u);
      const arc = Math.sin(u * Math.PI);
      planted = false;
      heightFactor = smoothU;
      liftZ = arc * 0.115 * reachBlend;
      outwardArc = arc * 0.055 * reachBlend;
      grip = 1 - arc * 0.85 * reachBlend;
    }
    const lateralLead = THREE2.MathUtils.clamp(vx * 0.025, -0.1, 0.1);
    const highOffset = Math.min(0.37, armReach * 0.68);
    const lowOffset = -Math.min(0.05, armReach * 0.09);
    const baseSpread = sideSign * (0.11 + outwardArc);
    const idealX = THREE2.MathUtils.clamp(
      shoulderWorld.x + baseSpread + lateralLead,
      -CLIFF_CONSTANTS.HALF_PLAY_WIDTH - 0.15,
      CLIFF_CONSTANTS.HALF_PLAY_WIDTH + 0.15
    );
    const idealY = shoulderWorld.y + THREE2.MathUtils.lerp(lowOffset, highOffset, heightFactor);
    let targetX = idealX;
    let targetY = idealY;
    let surfaceZ = CLIFF_CONSTANTS.CLIFF_Z + 0.055;
    if (this.holdLookup && this.holdLookup(idealX, idealY, 0.36, this._ikHoldPos)) {
      const snapWeight = planted ? 0.62 : 0.35;
      targetX = THREE2.MathUtils.lerp(idealX, this._ikHoldPos.x, snapWeight);
      targetY = THREE2.MathUtils.lerp(idealY, this._ikHoldPos.y, snapWeight);
      surfaceZ = THREE2.MathUtils.lerp(surfaceZ, this._ikHoldPos.z, snapWeight);
    }
    outTarget.set(targetX, targetY, surfaceZ + liftZ);
    return { planted, grip };
  }
  orientVrmHandToCliff(side, grip) {
    const handBone = this.vrmBones[side === "left" ? "leftHand" : "rightHand"];
    const basis = side === "left" ? this.vrmHandBasis.left : this.vrmHandBasis.right;
    if (!handBone || !basis || !handBone.node.parent) return;
    const inwardX = side === "left" ? 0.16 : -0.16;
    const hookZ = THREE2.MathUtils.lerp(-0.14, -0.34, grip);
    this._handFWorld.set(inwardX, 0.94, hookZ).normalize();
    this._handPWorld.set(0, THREE2.MathUtils.lerp(-0.08, -0.26, grip), -0.96).normalize();
    this._handPWorld.addScaledVector(this._handFWorld, -this._handPWorld.dot(this._handFWorld)).normalize();
    this._handSWorld.crossVectors(this._handFWorld, this._handPWorld).normalize();
    this._handMatL.makeBasis(basis.fingerDir, basis.palmDir, basis.sideDir).transpose();
    this._handMatW.makeBasis(this._handFWorld, this._handPWorld, this._handSWorld);
    this._handMatR.multiplyMatrices(this._handMatW, this._handMatL);
    this._handQTarget.setFromRotationMatrix(this._handMatR);
    handBone.node.parent.getWorldQuaternion(this._handQParentInv).invert();
    handBone.node.quaternion.copy(this._handQParentInv).multiply(this._handQTarget);
    handBone.node.updateMatrixWorld(true);
  }
  applyVrmFingerCurl(leftGrip, rightGrip) {
    if (this.vrmFingers.length === 0) return;
    for (let i = 0; i < this.vrmFingers.length; i++) {
      const f = this.vrmFingers[i];
      const grip = f.side === "left" ? leftGrip : rightGrip;
      let angle;
      if (f.isThumb) {
        const base = f.segment === 0 ? 0.42 : f.segment === 1 ? 0.52 : 0.45;
        angle = THREE2.MathUtils.lerp(0.08, base, grip);
      } else {
        const openAngle = f.segment === 0 ? 0.12 : f.segment === 1 ? 0.16 : 0.1;
        const gripAngle = f.segment === 0 ? 0.68 : f.segment === 1 ? 0.92 : 0.72;
        angle = THREE2.MathUtils.lerp(openAngle, gripAngle, grip);
      }
      this._fingerQ.setFromAxisAngle(f.localCurlAxis, angle);
      f.node.quaternion.copy(f.restQuat).multiply(this._fingerQ);
    }
  }
  resetVrmHandsAndFingers() {
    const lh = this.vrmBones.leftHand;
    if (lh) lh.node.quaternion.copy(lh.restQuat);
    const rh = this.vrmBones.rightHand;
    if (rh) rh.node.quaternion.copy(rh.restQuat);
    for (let i = 0; i < this.vrmFingers.length; i++) {
      const f = this.vrmFingers[i];
      f.node.quaternion.copy(f.restQuat);
    }
  }
  updateAnim(mode, dt, elapsed, moveSpeed, vx, dodgeDir, isOverheadCamera = false, snapHeadTilt = false) {
    let stepped = false;
    this.lastAnimMode = mode;
    this.contactPuffs.update(dt);
    const targetLookUp = mode === "climbing" && isOverheadCamera ? 1 : 0;
    if (snapHeadTilt || mode === "title" || mode === "summit" || mode === "falling") {
      this.overheadLookBlend = targetLookUp;
    } else {
      this.overheadLookBlend = THREE2.MathUtils.lerp(
        this.overheadLookBlend,
        targetLookUp,
        Math.min(1, dt * 12)
      );
    }
    const isActivelyMoving = mode === "climbing" && moveSpeed > 0.15;
    const targetReachBlend = isActivelyMoving ? 1 : 0;
    this.reachActivityBlend = THREE2.MathUtils.lerp(
      this.reachActivityBlend,
      targetReachBlend,
      Math.min(1, dt * 10)
    );
    if (mode === "climbing") {
      const prevHalf = Math.floor(this.climbPhase / Math.PI);
      const phaseVel = isActivelyMoving ? 2.4 + moveSpeed * 1.45 : 0;
      this.climbPhase += phaseVel * dt;
      const nextHalf = Math.floor(this.climbPhase / Math.PI);
      if (nextHalf > prevHalf && moveSpeed > 0.25) {
        stepped = true;
      }
    }
    if (mode === "summit") {
      this.summitTime += dt;
    } else {
      this.summitTime = 0;
      if (this.activeRoot) {
        this.activeRoot.scale.set(1, 1, 1);
        if (this.isCustomAvatar) {
          this.activeRoot.position.y = 0;
        }
      }
    }
    if (this.isCustomAvatar) {
      this.updateCustomAvatarAnim(mode, dt, elapsed, moveSpeed, vx, dodgeDir);
    } else {
      this.updateDefaultRigAnim(mode, dt, elapsed, moveSpeed, vx, dodgeDir);
    }
    if (this.useBlobShadow) {
      const jh = mode === "summit" ? this._summitState.jumpHeight : 0;
      const af = mode === "summit" ? this._summitState.airFactor : 0;
      this.updateBlobShadow(mode, jh, af);
    }
    return stepped;
  }
  updateDefaultRigAnim(mode, dt, elapsed, moveSpeed, vx, dodgeDir) {
    const j = this.defaultJoints;
    if (mode === "title") {
      this.bodyPivot.position.set(0, 0, 0);
      if (this.defaultRoot) {
        this.defaultRoot.position.y = 0;
        this.defaultRoot.scale.set(1, 1, 1);
      }
      this.bodyPivot.rotation.set(0, Math.PI, 0);
      const bob = Math.sin(elapsed * 3.2) * 0.04;
      if (j.pelvis) j.pelvis.position.y = 0.82 + bob;
      if (j.torso) j.torso.rotation.set(0.05, Math.sin(elapsed * 1.6) * 0.08, 0);
      if (j.head) j.head.rotation.set(-0.05, Math.sin(elapsed * 1.8) * 0.12, Math.sin(elapsed * 2.2) * 0.06);
      if (j.ponytail) j.ponytail.rotation.set(0.1 + Math.sin(elapsed * 3.2) * 0.14, 0, Math.sin(elapsed * 2) * 0.1);
      if (j.rightUpperArm) j.rightUpperArm.rotation.set(0.2, 0, 2.55 + Math.sin(elapsed * 7.5) * 0.25);
      if (j.rightForearm) j.rightForearm.rotation.set(0, 0, 0.35 + Math.sin(elapsed * 7.5) * 0.22);
      if (j.rightHand) j.rightHand.rotation.set(0, 0, 0);
      if (j.leftUpperArm) j.leftUpperArm.rotation.set(0.1, 0, -0.55);
      if (j.leftForearm) j.leftForearm.rotation.set(0.35, 0, 0.85);
      if (j.leftHand) j.leftHand.rotation.set(0, 0, 0);
      if (j.leftThigh) j.leftThigh.rotation.set(0.06, 0, -0.05);
      if (j.leftShin) j.leftShin.rotation.set(-0.08, 0, 0);
      if (j.rightThigh) j.rightThigh.rotation.set(-0.04, 0, 0.05);
      if (j.rightShin) j.rightShin.rotation.set(-0.05, 0, 0);
      return;
    }
    if (mode === "summit") {
      this.bodyPivot.position.set(0, 0, 0);
      const { jumpHeight, airFactor, crouchFactor, squashX, squashY, spinY } = this.computeSummitJumpState();
      const wave = Math.sin(this.summitTime * 11) * 0.22;
      this.bodyPivot.rotation.set(0, Math.PI + spinY, Math.sin(this.summitTime * 4.5) * 0.06 * airFactor);
      if (this.defaultRoot) {
        this.defaultRoot.position.y = jumpHeight;
        this.defaultRoot.scale.set(squashX, squashY, squashX);
      }
      if (j.pelvis) j.pelvis.position.y = 0.82 - crouchFactor * 0.12;
      if (j.torso) j.torso.rotation.set(-0.08 - airFactor * 0.08, Math.sin(this.summitTime * 3.2) * 0.14, 0);
      if (j.head) j.head.rotation.set(0.14 * airFactor, Math.sin(this.summitTime * 3.2) * 0.12, Math.sin(this.summitTime * 5) * 0.08);
      if (j.ponytail) j.ponytail.rotation.set(0.3 + airFactor * 0.5 + Math.sin(this.summitTime * 10) * 0.2, 0, 0);
      if (j.leftUpperArm) j.leftUpperArm.rotation.set(0.22, 0, -2.55 - airFactor * 0.35 - wave);
      if (j.leftForearm) j.leftForearm.rotation.set(0, 0, -0.25 - wave * 0.5);
      if (j.leftHand) j.leftHand.rotation.set(0, 0, 0);
      if (j.rightUpperArm) j.rightUpperArm.rotation.set(0.22, 0, 2.55 + airFactor * 0.35 + wave);
      if (j.rightForearm) j.rightForearm.rotation.set(0, 0, 0.25 + wave * 0.5);
      if (j.rightHand) j.rightHand.rotation.set(0, 0, 0);
      if (j.leftThigh) j.leftThigh.rotation.set(0.15 + crouchFactor * 0.45 + airFactor * 0.55, 0, -0.14 - airFactor * 0.22);
      if (j.leftShin) j.leftShin.rotation.set(-(0.2 + crouchFactor * 0.65 + airFactor * 0.95), 0, 0);
      if (j.rightThigh) j.rightThigh.rotation.set(0.15 + crouchFactor * 0.45 + airFactor * 0.55, 0, 0.14 + airFactor * 0.22);
      if (j.rightShin) j.rightShin.rotation.set(-(0.2 + crouchFactor * 0.65 + airFactor * 0.95), 0, 0);
      return;
    }
    if (mode === "falling") {
      this.bodyPivot.position.set(0, 0, 0);
      if (this.defaultRoot) {
        this.defaultRoot.position.y = 0;
        this.defaultRoot.scale.set(1, 1, 1);
      }
      this.bodyPivot.rotation.x += dt * 5.2;
      this.bodyPivot.rotation.z += dt * 2.6;
      if (j.leftUpperArm) j.leftUpperArm.rotation.set(0.8, 0, -2.2 + Math.sin(elapsed * 16) * 0.4);
      if (j.leftHand) j.leftHand.rotation.set(0, 0, 0);
      if (j.rightUpperArm) j.rightUpperArm.rotation.set(0.8, 0, 2.2 - Math.sin(elapsed * 16) * 0.4);
      if (j.rightHand) j.rightHand.rotation.set(0, 0, 0);
      if (j.leftThigh) j.leftThigh.rotation.set(0.55, 0, -0.25);
      if (j.leftShin) j.leftShin.rotation.set(-0.55, 0, 0);
      if (j.rightThigh) j.rightThigh.rotation.set(-0.25, 0, 0.25);
      if (j.rightShin) j.rightShin.rotation.set(-0.35, 0, 0);
      if (j.ponytail) j.ponytail.rotation.set(-0.6, 0, Math.sin(elapsed * 18) * 0.3);
      return;
    }
    this.bodyPivot.position.set(0, 0, -0.1);
    if (this.defaultRoot) {
      this.defaultRoot.position.y = 0;
      this.defaultRoot.scale.set(1, 1, 1);
    }
    const leanZ = THREE2.MathUtils.clamp(-vx * 0.055 - dodgeDir * 0.35, -0.45, 0.45);
    this.bodyPivot.rotation.set(0, 0, THREE2.MathUtils.lerp(this.bodyPivot.rotation.z, leanZ, Math.min(1, dt * 14)));
    const s = Math.sin(this.climbPhase);
    const c = Math.cos(this.climbPhase);
    if (mode === "hit") {
      if (j.pelvis) j.pelvis.position.y = 0.78;
      if (j.torso) j.torso.rotation.set(-0.28, 0, Math.sin(elapsed * 28) * 0.16);
      if (j.head) j.head.rotation.set(0.32, 0, 0);
      if (j.leftUpperArm) j.leftUpperArm.rotation.set(1.5, 0, -0.9);
      if (j.leftForearm) j.leftForearm.rotation.set(0.35, 0, 0.15);
      if (j.leftHand) j.leftHand.rotation.set(0, 0, 0);
      if (j.rightUpperArm) j.rightUpperArm.rotation.set(1.5, 0, 0.9);
      if (j.rightForearm) j.rightForearm.rotation.set(0.35, 0, -0.15);
      if (j.rightHand) j.rightHand.rotation.set(0, 0, 0);
      if (j.leftThigh) j.leftThigh.rotation.set(0.45, 0, -0.22);
      if (j.leftShin) j.leftShin.rotation.set(-0.65, 0, 0);
      if (j.rightThigh) j.rightThigh.rotation.set(0.45, 0, 0.22);
      if (j.rightShin) j.rightShin.rotation.set(-0.65, 0, 0);
      return;
    }
    const lookUp = this.overheadLookBlend;
    const breath = Math.sin(elapsed * 2.6) * 8e-3 * (1 - this.reachActivityBlend);
    if (j.pelvis) j.pelvis.position.y = 0.82 + Math.abs(s) * 0.042 + breath;
    if (j.torso) j.torso.rotation.set(0.1 + lookUp * 0.06, -s * 0.14, -s * 0.05);
    if (j.head) j.head.rotation.set(THREE2.MathUtils.lerp(0.36, 1.4, lookUp), s * 0.08, 0);
    if (j.ponytail) j.ponytail.rotation.set(0.28 - lookUp * 0.3 + Math.abs(c) * 0.22, 0, -vx * 0.08 + s * 0.16);
    if (j.leftThigh) j.leftThigh.rotation.set(0.72 + s * 0.42, 0, -0.26);
    if (j.leftShin) j.leftShin.rotation.set(-0.95 - s * 0.38, 0, 0);
    if (j.rightThigh) j.rightThigh.rotation.set(0.72 - s * 0.42, 0, 0.26);
    if (j.rightShin) j.rightShin.rotation.set(-0.95 + s * 0.38, 0, 0);
    if (j.leftUpperArm && j.leftForearm && j.rightUpperArm && j.rightForearm) {
      this.group.updateMatrixWorld(true);
      j.leftUpperArm.getWorldPosition(this._ikShoulderL);
      j.rightUpperArm.getWorldPosition(this._ikShoulderR);
      const defaultArmReach = 0.44;
      const leftState = this.computeHandCycleTarget("left", 0, this._ikShoulderL, defaultArmReach, vx, this._ikTargetL);
      const rightState = this.computeHandCycleTarget("right", Math.PI, this._ikShoulderR, defaultArmReach, vx, this._ikTargetR);
      this._ikPoleL.set(-0.68, -0.45, 0.58).normalize();
      this._ikPoleR.set(0.68, -0.45, 0.58).normalize();
      this.solveTwoBoneArmIK(
        j.leftUpperArm,
        this.identityQuat,
        j.leftForearm,
        this.identityQuat,
        j.leftHand ?? null,
        this._ikTargetL,
        this._ikPoleL,
        this.leftHandWorld
      );
      this.solveTwoBoneArmIK(
        j.rightUpperArm,
        this.identityQuat,
        j.rightForearm,
        this.identityQuat,
        j.rightHand ?? null,
        this._ikTargetR,
        this._ikPoleR,
        this.rightHandWorld
      );
      if (j.leftHand) {
        j.leftHand.rotation.set(-0.28 - leftState.grip * 0.34, 0, 0.12 * leftState.grip);
      }
      if (j.rightHand) {
        j.rightHand.rotation.set(-0.28 - rightState.grip * 0.34, 0, -0.12 * rightState.grip);
      }
      if (leftState.planted && !this.prevLeftPlanted && moveSpeed > 0.25) {
        this.contactPuffs.spawn(this.leftHandWorld.x, this.leftHandWorld.y, CLIFF_CONSTANTS.CLIFF_Z + 0.065);
      }
      if (rightState.planted && !this.prevRightPlanted && moveSpeed > 0.25) {
        this.contactPuffs.spawn(this.rightHandWorld.x, this.rightHandWorld.y, CLIFF_CONSTANTS.CLIFF_Z + 0.065);
      }
      this.prevLeftPlanted = leftState.planted;
      this.prevRightPlanted = rightState.planted;
    }
  }
  updateCustomAvatarAnim(mode, dt, elapsed, moveSpeed, vx, dodgeDir) {
    const d = this.vrmIs10 ? 1 : -1;
    if (mode === "title") {
      this.bodyPivot.position.set(0, 0, 0);
      this.bodyPivot.rotation.set(0, Math.PI, 0);
      const bob = Math.sin(elapsed * 3.2) * 0.035;
      if (this.customRoot) {
        this.customRoot.position.y = this.hasVrmBones ? bob * 0.5 : bob;
        this.customRoot.rotation.set(0, 0, 0);
        this.customRoot.scale.set(1, 1, 1);
      }
      if (this.hasVrmBones) {
        this.setVrmBoneDelta("spine", 0.04 * d, Math.sin(elapsed * 1.6) * 0.08, 0);
        this.setVrmBoneDelta("chest", 0.02 * d, Math.sin(elapsed * 1.6) * 0.06, 0);
        this.setVrmBoneDelta("neck", 0, 0, 0);
        this.setVrmBoneDelta("head", -0.05 * d, Math.sin(elapsed * 1.8) * 0.12, Math.sin(elapsed * 2.2) * 0.05 * d);
        this.setVrmBoneDelta("rightUpperArm", 0.15 * d, 0.2, (-0.95 - Math.sin(elapsed * 7.2) * 0.22) * d);
        this.setVrmBoneDelta("rightLowerArm", 0, 0.15, (-0.45 - Math.sin(elapsed * 7.2) * 0.25) * d);
        this.setVrmBoneDelta("leftUpperArm", 0.08 * d, -0.1, -1.15 * d);
        this.setVrmBoneDelta("leftLowerArm", 0, -0.25, -0.2 * d);
        this.setVrmBoneDelta("leftUpperLeg", -0.04 * d, 0, -0.04 * d);
        this.setVrmBoneDelta("leftLowerLeg", 0.06 * d, 0, 0);
        this.setVrmBoneDelta("rightUpperLeg", 0.04 * d, 0, 0.04 * d);
        this.setVrmBoneDelta("rightLowerLeg", 0.04 * d, 0, 0);
        this.resetVrmHandsAndFingers();
      }
      return;
    }
    if (mode === "summit") {
      this.bodyPivot.position.set(0, 0, 0);
      const { jumpHeight, airFactor, crouchFactor, squashX, squashY, spinY } = this.computeSummitJumpState();
      const wave = Math.sin(this.summitTime * 11) * 0.24;
      this.bodyPivot.rotation.set(0, Math.PI + spinY, Math.sin(this.summitTime * 4.5) * 0.07 * airFactor);
      if (this.customRoot) {
        this.customRoot.position.y = jumpHeight;
        this.customRoot.rotation.set(0, 0, 0);
        this.customRoot.scale.set(squashX, squashY, squashX);
      }
      if (this.hasVrmBones) {
        this.setVrmBoneDelta("spine", (-0.06 - airFactor * 0.08) * d, Math.sin(this.summitTime * 3.2) * 0.12, 0);
        this.setVrmBoneDelta("chest", -0.06 * airFactor * d, 0, 0);
        this.setVrmBoneDelta("neck", 0, 0, 0);
        this.setVrmBoneDelta("head", -0.14 * airFactor * d, Math.sin(this.summitTime * 3.2) * 0.1, Math.sin(this.summitTime * 5) * 0.08 * d);
        this.setVrmBoneDelta("leftUpperArm", 0.15 * d, -0.15, (0.95 + airFactor * 0.28 + wave) * d);
        this.setVrmBoneDelta("leftLowerArm", 0, 0, (0.18 + wave * 0.4) * d);
        this.setVrmBoneDelta("rightUpperArm", 0.15 * d, 0.15, (-0.95 - airFactor * 0.28 - wave) * d);
        this.setVrmBoneDelta("rightLowerArm", 0, 0, (-0.18 - wave * 0.4) * d);
        this.setVrmBoneDelta("leftUpperLeg", (-0.12 - crouchFactor * 0.4 - airFactor * 0.52) * d, 0, (0.08 + airFactor * 0.18) * d);
        this.setVrmBoneDelta("leftLowerLeg", (0.18 + crouchFactor * 0.65 + airFactor * 0.9) * d, 0, 0);
        this.setVrmBoneDelta("rightUpperLeg", (-0.12 - crouchFactor * 0.4 - airFactor * 0.52) * d, 0, (-0.08 - airFactor * 0.18) * d);
        this.setVrmBoneDelta("rightLowerLeg", (0.18 + crouchFactor * 0.65 + airFactor * 0.9) * d, 0, 0);
        this.resetVrmHandsAndFingers();
      }
      return;
    }
    if (mode === "falling") {
      this.bodyPivot.position.set(0, 0, 0);
      if (this.customRoot) {
        this.customRoot.position.y = 0;
        this.customRoot.rotation.set(0, 0, 0);
        this.customRoot.scale.set(1, 1, 1);
      }
      this.bodyPivot.rotation.x += dt * 5.2;
      this.bodyPivot.rotation.z += dt * 2.6;
      if (this.hasVrmBones) {
        this.setVrmBoneDelta("neck", 0, 0, 0);
        this.setVrmBoneDelta("leftUpperArm", -0.4 * d, -0.3, (0.8 + Math.sin(elapsed * 16) * 0.35) * d);
        this.setVrmBoneDelta("rightUpperArm", -0.4 * d, 0.3, (-0.8 - Math.sin(elapsed * 16) * 0.35) * d);
        this.setVrmBoneDelta("leftUpperLeg", -0.5 * d, 0, 0.2 * d);
        this.setVrmBoneDelta("rightUpperLeg", 0.35 * d, 0, -0.2 * d);
        this.resetVrmHandsAndFingers();
      }
      return;
    }
    this.bodyPivot.position.set(0, 0, -0.09);
    const leanZ = THREE2.MathUtils.clamp(-vx * 0.055 - dodgeDir * 0.35, -0.45, 0.45);
    this.bodyPivot.rotation.set(0, 0, THREE2.MathUtils.lerp(this.bodyPivot.rotation.z, leanZ, Math.min(1, dt * 14)));
    const s = Math.sin(this.climbPhase);
    if (this.customRoot) {
      const breath = Math.sin(elapsed * 2.6) * 8e-3 * (1 - this.reachActivityBlend);
      this.customRoot.position.y = this.hasVrmBones ? Math.abs(s) * 0.032 + breath : Math.abs(s) * 0.08;
      this.customRoot.scale.set(1, 1, 1);
    }
    if (!this.hasVrmBones) {
      if (this.customRoot) {
        this.customRoot.rotation.z = mode === "hit" ? Math.sin(elapsed * 28) * 0.2 : s * 0.1;
        this.customRoot.rotation.x = mode === "hit" ? -0.25 : 0.06;
      }
      return;
    }
    if (mode === "hit") {
      this.setVrmBoneDelta("spine", -0.25 * d, 0, Math.sin(elapsed * 28) * 0.16 * d);
      this.setVrmBoneDelta("neck", 0, 0, 0);
      this.setVrmBoneDelta("head", -0.3 * d, 0, 0);
      this.setVrmBoneDelta("leftUpperArm", -0.4 * d, -0.5, 0.5 * d);
      this.setVrmBoneDelta("rightUpperArm", -0.4 * d, 0.5, -0.5 * d);
      this.resetVrmHandsAndFingers();
      return;
    }
    const lookUp = this.overheadLookBlend;
    const hasChest = Boolean(this.vrmBones.chest);
    const spinePitch = THREE2.MathUtils.lerp(0.08, hasChest ? -0.1 : -0.24, lookUp);
    const chestPitch = THREE2.MathUtils.lerp(0.05, -0.18, lookUp);
    this.setVrmBoneDelta("spine", spinePitch * d, -s * 0.12, -s * 0.04 * d);
    this.setVrmBoneDelta("chest", chestPitch * d, -s * 0.08, 0);
    if (this.vrmBones.neck) {
      this.setVrmBoneDelta("neck", THREE2.MathUtils.lerp(0, -0.62, lookUp) * d, 0, 0);
      this.setVrmBoneDelta("head", THREE2.MathUtils.lerp(-0.34, -0.96, lookUp) * d, s * 0.08, 0);
    } else {
      this.setVrmBoneDelta("head", THREE2.MathUtils.lerp(-0.34, -1.52, lookUp) * d, s * 0.08, 0);
    }
    this.setVrmBoneDelta("leftUpperLeg", (-0.65 - s * 0.4) * d, 0, 0.22 * d);
    this.setVrmBoneDelta("leftLowerLeg", (0.88 + s * 0.36) * d, 0, 0);
    this.setVrmBoneDelta("rightUpperLeg", (-0.65 + s * 0.4) * d, 0, -0.22 * d);
    this.setVrmBoneDelta("rightLowerLeg", (0.88 - s * 0.36) * d, 0, 0);
    const lUpper = this.vrmBones.leftUpperArm;
    const lLower = this.vrmBones.leftLowerArm;
    const rUpper = this.vrmBones.rightUpperArm;
    const rLower = this.vrmBones.rightLowerArm;
    if (lUpper && lLower && rUpper && rLower) {
      this.group.updateMatrixWorld(true);
      lUpper.node.getWorldPosition(this._ikShoulderL);
      rUpper.node.getWorldPosition(this._ikShoulderR);
      lLower.node.getWorldPosition(this._ikE);
      const upperLen = this._ikShoulderL.distanceTo(this._ikE);
      const lHandNode = this.vrmBones.leftHand?.node ?? null;
      const rHandNode = this.vrmBones.rightHand?.node ?? null;
      let lowerLen = upperLen * 0.92;
      if (lHandNode) {
        lHandNode.getWorldPosition(this._ikH);
        lowerLen = this._ikE.distanceTo(this._ikH);
      }
      const armReach = Math.max(0.36, upperLen + lowerLen);
      const leftState = this.computeHandCycleTarget("left", 0, this._ikShoulderL, armReach, vx, this._ikTargetL);
      const rightState = this.computeHandCycleTarget("right", Math.PI, this._ikShoulderR, armReach, vx, this._ikTargetR);
      this._ikPoleL.set(-0.68, -0.45, 0.58).normalize();
      this._ikPoleR.set(0.68, -0.45, 0.58).normalize();
      this.solveTwoBoneArmIK(
        lUpper.node,
        lUpper.restQuat,
        lLower.node,
        lLower.restQuat,
        lHandNode,
        this._ikTargetL,
        this._ikPoleL,
        this.leftHandWorld
      );
      this.solveTwoBoneArmIK(
        rUpper.node,
        rUpper.restQuat,
        rLower.node,
        rLower.restQuat,
        rHandNode,
        this._ikTargetR,
        this._ikPoleR,
        this.rightHandWorld
      );
      this.orientVrmHandToCliff("left", leftState.grip);
      this.orientVrmHandToCliff("right", rightState.grip);
      this.applyVrmFingerCurl(leftState.grip, rightState.grip);
      if (leftState.planted && !this.prevLeftPlanted && moveSpeed > 0.25) {
        this.contactPuffs.spawn(this.leftHandWorld.x, this.leftHandWorld.y, CLIFF_CONSTANTS.CLIFF_Z + 0.065);
      }
      if (rightState.planted && !this.prevRightPlanted && moveSpeed > 0.25) {
        this.contactPuffs.spawn(this.rightHandWorld.x, this.rightHandWorld.y, CLIFF_CONSTANTS.CLIFF_Z + 0.065);
      }
      this.prevLeftPlanted = leftState.planted;
      this.prevRightPlanted = rightState.planted;
    } else {
      const c = Math.cos(this.climbPhase);
      this.setVrmBoneDelta("leftUpperArm", (0.35 + s * 0.25) * d, -0.95 - c * 0.12, (0.85 + s * 0.35) * d);
      this.setVrmBoneDelta("leftLowerArm", 0, -0.55 + s * 0.25, 0.25 * d);
      this.setVrmBoneDelta("rightUpperArm", (0.35 - s * 0.25) * d, 0.95 - c * 0.12, (-0.85 + s * 0.35) * d);
      this.setVrmBoneDelta("rightLowerArm", 0, 0.55 + s * 0.25, -0.25 * d);
    }
  }
};

// src/finale.ts
import * as THREE3 from "three";
var MAX_CONFETTI = 340;
var MAX_STARS = 120;
var MAX_SPARKLES = 150;
var MAX_STREAMERS = 72;
var CONCERT_PALETTE = [
  16722565,
  // Vibrant neon pink
  54527,
  // Electric cyan
  16765990,
  // Stage gold
  10942254,
  // Neon lime
  12616956,
  // Concert violet
  16739229,
  // Coral rose
  16777215,
  // Pure spotlight white
  3718648
  // Sky sparkle
];
var STAR_PALETTE = [16765990, 16777215, 16735400, 8319743, 16707722];
function createStarShapeGeometry(points, outerR, innerR) {
  const shape = new THREE3.Shape();
  const step = Math.PI / points;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = i * step - Math.PI * 0.5;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE3.ShapeGeometry(shape);
}
function createWavyStreamerGeometry() {
  const geo = new THREE3.PlaneGeometry(0.13, 1.35, 1, 6);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = (y / 1.35 + 0.5) * Math.PI * 2.2;
    pos.setZ(i, Math.sin(t) * 0.14);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}
function createSpotlightBeamTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.72)");
  grad.addColorStop(0.28, "rgba(255, 255, 255, 0.34)");
  grad.addColorStop(0.75, "rgba(255, 255, 255, 0.08)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE3.CanvasTexture(canvas);
  tex.colorSpace = THREE3.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
function createStageFloorTexture() {
  const size = 256;
  const half = size * 0.5;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);
  const bgGrad = ctx.createRadialGradient(half, half, 8, half, half, half);
  bgGrad.addColorStop(0, "rgba(255, 245, 180, 0.85)");
  bgGrad.addColorStop(0.32, "rgba(255, 42, 133, 0.42)");
  bgGrad.addColorStop(0.68, "rgba(0, 212, 255, 0.24)");
  bgGrad.addColorStop(1, "rgba(0, 212, 255, 0.0)");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(255, 212, 38, 0.92)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(half, half, half - 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(0, 212, 255, 0.85)";
  ctx.lineWidth = 3.5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(half, half, half - 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 64 : 28;
    const angle = i * Math.PI / 5 - Math.PI * 0.5;
    const x = half + Math.cos(angle) * r;
    const y = half + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(255, 253, 224, 0.55)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
  ctx.lineWidth = 4;
  ctx.stroke();
  const tex = new THREE3.CanvasTexture(canvas);
  tex.colorSpace = THREE3.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
function createEmptyPool(count) {
  const pool = [];
  for (let i = 0; i < count; i++) {
    pool.push({
      active: false,
      px: 0,
      py: 0,
      pz: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      rvx: 0,
      rvy: 0,
      rvz: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      life: 0,
      maxLife: 1,
      gravity: 3,
      drag: 0.98,
      swayAmp: 0,
      swayFreq: 0,
      phase: 0,
      twinkle: false
    });
  }
  return pool;
}
var SummitFinaleEffects = class {
  group = new THREE3.Group();
  dummy = new THREE3.Object3D();
  // Instanced particle systems (4 draw calls total for 680+ particles)
  confettiMesh;
  confettiPool;
  starMesh;
  starPool;
  sparkleMesh;
  sparklePool;
  streamerMesh;
  streamerPool;
  // Stage glow & sweeping spotlights
  stageFloorMesh;
  stageFloorMat;
  pulseRings = [];
  spotlights = [];
  stageLight;
  // Runtime state
  active = false;
  centerX = 0;
  centerY = CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.42;
  centerZ = -1.35;
  finaleTime = 0;
  volleyTimer = 0;
  showerTimer = 0;
  pulseTimer = 0;
  volleySide = 1;
  constructor(scene) {
    this.group.visible = false;
    scene.add(this.group);
    const tmpCol = new THREE3.Color();
    const confettiGeo = new THREE3.PlaneGeometry(0.24, 0.14);
    const confettiMat = new THREE3.MeshBasicMaterial({
      color: 16777215,
      side: THREE3.DoubleSide
    });
    this.confettiMesh = new THREE3.InstancedMesh(confettiGeo, confettiMat, MAX_CONFETTI);
    this.confettiMesh.frustumCulled = false;
    this.confettiMesh.count = 0;
    this.confettiMesh.visible = false;
    this.confettiPool = createEmptyPool(MAX_CONFETTI);
    for (let i = 0; i < MAX_CONFETTI; i++) {
      tmpCol.setHex(CONCERT_PALETTE[i % CONCERT_PALETTE.length]);
      this.confettiMesh.setColorAt(i, tmpCol);
    }
    if (this.confettiMesh.instanceColor) this.confettiMesh.instanceColor.needsUpdate = true;
    this.group.add(this.confettiMesh);
    const starGeo = createStarShapeGeometry(5, 0.22, 0.095);
    const starMat = new THREE3.MeshBasicMaterial({
      color: 16777215,
      side: THREE3.DoubleSide
    });
    this.starMesh = new THREE3.InstancedMesh(starGeo, starMat, MAX_STARS);
    this.starMesh.frustumCulled = false;
    this.starMesh.count = 0;
    this.starMesh.visible = false;
    this.starPool = createEmptyPool(MAX_STARS);
    for (let i = 0; i < MAX_STARS; i++) {
      tmpCol.setHex(STAR_PALETTE[i % STAR_PALETTE.length]);
      this.starMesh.setColorAt(i, tmpCol);
    }
    if (this.starMesh.instanceColor) this.starMesh.instanceColor.needsUpdate = true;
    this.group.add(this.starMesh);
    const sparkleGeo = createStarShapeGeometry(4, 0.16, 0.036);
    const sparkleMat = new THREE3.MeshBasicMaterial({
      color: 16777215,
      transparent: true,
      opacity: 0.92,
      blending: THREE3.AdditiveBlending,
      depthWrite: false,
      side: THREE3.DoubleSide
    });
    this.sparkleMesh = new THREE3.InstancedMesh(sparkleGeo, sparkleMat, MAX_SPARKLES);
    this.sparkleMesh.frustumCulled = false;
    this.sparkleMesh.count = 0;
    this.sparkleMesh.visible = false;
    this.sparklePool = createEmptyPool(MAX_SPARKLES);
    for (let i = 0; i < MAX_SPARKLES; i++) {
      tmpCol.setHex(STAR_PALETTE[i % STAR_PALETTE.length]);
      this.sparkleMesh.setColorAt(i, tmpCol);
    }
    if (this.sparkleMesh.instanceColor) this.sparkleMesh.instanceColor.needsUpdate = true;
    this.group.add(this.sparkleMesh);
    const streamerGeo = createWavyStreamerGeometry();
    const streamerMat = new THREE3.MeshBasicMaterial({
      color: 16777215,
      side: THREE3.DoubleSide
    });
    this.streamerMesh = new THREE3.InstancedMesh(streamerGeo, streamerMat, MAX_STREAMERS);
    this.streamerMesh.frustumCulled = false;
    this.streamerMesh.count = 0;
    this.streamerMesh.visible = false;
    this.streamerPool = createEmptyPool(MAX_STREAMERS);
    for (let i = 0; i < MAX_STREAMERS; i++) {
      tmpCol.setHex(CONCERT_PALETTE[i % CONCERT_PALETTE.length]);
      this.streamerMesh.setColorAt(i, tmpCol);
    }
    if (this.streamerMesh.instanceColor) this.streamerMesh.instanceColor.needsUpdate = true;
    this.group.add(this.streamerMesh);
    const stageTex = createStageFloorTexture();
    this.stageFloorMat = new THREE3.MeshBasicMaterial({
      map: stageTex,
      transparent: true,
      opacity: 0.92,
      blending: THREE3.AdditiveBlending,
      depthWrite: false
    });
    this.stageFloorMesh = new THREE3.Mesh(new THREE3.PlaneGeometry(5.2, 5.2), this.stageFloorMat);
    this.stageFloorMesh.rotation.x = -Math.PI * 0.5;
    this.group.add(this.stageFloorMesh);
    const ringGeo = new THREE3.RingGeometry(0.88, 1, 32);
    const ringColors = [16765990, 16722565];
    for (let i = 0; i < 2; i++) {
      const mat = new THREE3.MeshBasicMaterial({
        color: ringColors[i],
        transparent: true,
        opacity: 0,
        blending: THREE3.AdditiveBlending,
        depthWrite: false,
        side: THREE3.DoubleSide
      });
      const mesh = new THREE3.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.visible = false;
      this.group.add(mesh);
      this.pulseRings.push({
        mesh,
        mat,
        age: 0,
        duration: 1.35,
        active: false
      });
    }
    const beamTex = createSpotlightBeamTexture();
    const beamHeight = 13.5;
    const beamGeo = new THREE3.ConeGeometry(1.75, beamHeight, 16, 1, true);
    beamGeo.translate(0, -beamHeight * 0.5, 0);
    beamGeo.rotateX(Math.PI);
    const beamDefs = [
      { ox: -4.2, oz: 0.6, color: 16722565, yaw: 0.25, pitch: 0.34, amp: 0.26, freq: 1.45, phase: 0 },
      { ox: 4.2, oz: 0.6, color: 54527, yaw: -0.25, pitch: -0.34, amp: 0.26, freq: 1.55, phase: 1.6 },
      { ox: -3.2, oz: -2.8, color: 16765990, yaw: 0.15, pitch: 0.24, amp: 0.22, freq: 1.25, phase: 3.1 },
      { ox: 3.2, oz: -2.8, color: 12616956, yaw: -0.15, pitch: -0.24, amp: 0.22, freq: 1.35, phase: 4.5 }
    ];
    for (let i = 0; i < beamDefs.length; i++) {
      const d = beamDefs[i];
      const pivot = new THREE3.Group();
      pivot.userData.ox = d.ox;
      pivot.userData.oz = d.oz;
      const mat = new THREE3.MeshBasicMaterial({
        map: beamTex,
        color: d.color,
        transparent: true,
        opacity: 0.32,
        blending: THREE3.AdditiveBlending,
        depthWrite: false,
        side: THREE3.DoubleSide
      });
      const cone = new THREE3.Mesh(beamGeo, mat);
      pivot.add(cone);
      this.group.add(pivot);
      this.spotlights.push({
        pivot,
        mat,
        baseYaw: d.yaw,
        basePitch: d.pitch,
        sweepAmp: d.amp,
        sweepFreq: d.freq,
        phase: d.phase
      });
    }
    this.stageLight = new THREE3.PointLight(16769154, 0, 14, 2);
    this.group.add(this.stageLight);
  }
  start(x, y, z) {
    this.active = true;
    this.centerX = x;
    this.centerY = y;
    this.centerZ = z;
    this.finaleTime = 0;
    this.volleyTimer = 1.45;
    this.showerTimer = 0.08;
    this.pulseTimer = 1.1;
    this.volleySide = 1;
    this.clearPools();
    this.group.visible = true;
    const floorY = CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.445;
    this.stageFloorMesh.position.set(x, floorY, z);
    this.stageFloorMesh.scale.setScalar(0.15);
    for (let i = 0; i < this.spotlights.length; i++) {
      const s = this.spotlights[i];
      const ox = s.pivot.userData.ox;
      const oz = s.pivot.userData.oz;
      s.pivot.position.set(x + ox, floorY - 0.05, z + oz);
    }
    this.stageLight.position.set(x, y + 2.35, z + 2.4);
    this.stageLight.intensity = 4.2;
    this.triggerPulseRing(0);
    this.spawnCannonBurst(-1, 88, 20);
    this.spawnCannonBurst(1, 88, 20);
    this.spawnStarHalo(56);
    this.spawnSparkleFountain(72);
    this.spawnOverheadShower(24);
  }
  stop() {
    this.active = false;
    this.group.visible = false;
    this.stageLight.intensity = 0;
    this.clearPools();
  }
  clearPools() {
    const pools = [this.confettiPool, this.starPool, this.sparklePool, this.streamerPool];
    for (let p = 0; p < pools.length; p++) {
      const pool = pools[p];
      for (let i = 0; i < pool.length; i++) {
        pool[i].active = false;
      }
    }
    this.confettiMesh.count = 0;
    this.confettiMesh.visible = false;
    this.starMesh.count = 0;
    this.starMesh.visible = false;
    this.sparkleMesh.count = 0;
    this.sparkleMesh.visible = false;
    this.streamerMesh.count = 0;
    this.streamerMesh.visible = false;
    for (let i = 0; i < this.pulseRings.length; i++) {
      this.pulseRings[i].active = false;
      this.pulseRings[i].mesh.visible = false;
    }
  }
  triggerPulseRing(slotIndex) {
    const ring = slotIndex !== void 0 ? this.pulseRings[slotIndex % this.pulseRings.length] : this.pulseRings.find((r) => !r.active) ?? this.pulseRings[0];
    ring.active = true;
    ring.age = 0;
    ring.mesh.position.set(this.centerX, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.455, this.centerZ);
    ring.mesh.scale.setScalar(0.5);
    ring.mat.opacity = 0.85;
    ring.mesh.visible = true;
  }
  spawnCannonBurst(side, confettiCount, streamerCount) {
    const originX = this.centerX + side * 3.6;
    const originY = this.centerY + 0.45;
    const originZ = this.centerZ + 0.35;
    let spawned = 0;
    for (let i = 0; i < this.confettiPool.length && spawned < confettiCount; i++) {
      const p = this.confettiPool[i];
      if (p.active) continue;
      p.active = true;
      p.px = originX + (Math.random() - 0.5) * 0.8;
      p.py = originY + Math.random() * 0.6;
      p.pz = originZ + (Math.random() - 0.5) * 1.1;
      p.vx = -side * (2.2 + Math.random() * 4.2) + (Math.random() - 0.5) * 1.8;
      p.vy = 3.2 + Math.random() * 3.8;
      p.vz = (Math.random() - 0.5) * 3.8;
      p.rx = Math.random() * Math.PI * 2;
      p.ry = Math.random() * Math.PI * 2;
      p.rz = Math.random() * Math.PI * 2;
      p.rvx = (Math.random() - 0.5) * 14;
      p.rvy = (Math.random() - 0.5) * 14;
      p.rvz = (Math.random() - 0.5) * 12;
      const s = 0.8 + Math.random() * 0.85;
      p.scaleX = s;
      p.scaleY = s * (0.7 + Math.random() * 0.5);
      p.scaleZ = 1;
      p.life = 0;
      p.maxLife = 3.4 + Math.random() * 2;
      p.gravity = 2.05;
      p.drag = 0.962;
      p.swayAmp = 0.95 + Math.random() * 1.35;
      p.swayFreq = 3.2 + Math.random() * 2.8;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = false;
      spawned++;
    }
    let sSpawned = 0;
    for (let i = 0; i < this.streamerPool.length && sSpawned < streamerCount; i++) {
      const p = this.streamerPool[i];
      if (p.active) continue;
      p.active = true;
      p.px = originX + (Math.random() - 0.5) * 0.5;
      p.py = originY + 0.25 + Math.random() * 0.4;
      p.pz = originZ + (Math.random() - 0.5) * 0.8;
      p.vx = -side * (2.4 + Math.random() * 3.5) + (Math.random() - 0.5) * 1.3;
      p.vy = 3.6 + Math.random() * 3.4;
      p.vz = (Math.random() - 0.5) * 3.2;
      p.rx = (Math.random() - 0.5) * 1.6;
      p.ry = Math.random() * Math.PI * 2;
      p.rz = -side * (0.4 + Math.random() * 0.7);
      p.rvx = (Math.random() - 0.5) * 3.8;
      p.rvy = (Math.random() - 0.5) * 6.5;
      p.rvz = (Math.random() - 0.5) * 3.2;
      p.scaleX = 0.85 + Math.random() * 0.45;
      p.scaleY = 0.8 + Math.random() * 0.65;
      p.scaleZ = 1;
      p.life = 0;
      p.maxLife = 2.8 + Math.random() * 1.6;
      p.gravity = 2.65;
      p.drag = 0.972;
      p.swayAmp = 0.65 + Math.random() * 0.8;
      p.swayFreq = 2.6 + Math.random() * 2;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = false;
      sSpawned++;
    }
  }
  spawnStarHalo(count) {
    let spawned = 0;
    for (let i = 0; i < this.starPool.length && spawned < count; i++) {
      const p = this.starPool[i];
      if (p.active) continue;
      p.active = true;
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.75 + Math.random() * 2.8;
      p.px = this.centerX + Math.cos(angle) * radius;
      p.py = this.centerY + 0.5 + Math.random() * 2.6;
      p.pz = this.centerZ + Math.sin(angle) * radius;
      const outSpeed = 1 + Math.random() * 2.1;
      p.vx = Math.cos(angle) * outSpeed;
      p.vy = 1.3 + Math.random() * 2.4;
      p.vz = Math.sin(angle) * outSpeed;
      p.rx = (Math.random() - 0.5) * 0.6;
      p.ry = Math.random() * Math.PI * 2;
      p.rz = Math.random() * Math.PI * 2;
      p.rvx = (Math.random() - 0.5) * 2.5;
      p.rvy = (Math.random() - 0.5) * 5;
      p.rvz = (Math.random() - 0.5) * 5.5;
      const s = 0.58 + Math.random() * 0.85;
      p.scaleX = s;
      p.scaleY = s;
      p.scaleZ = s;
      p.life = 0;
      p.maxLife = 2 + Math.random() * 1.4;
      p.gravity = 0.95;
      p.drag = 0.97;
      p.swayAmp = 0.45;
      p.swayFreq = 3.5;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = true;
      spawned++;
    }
  }
  spawnSparkleFountain(count) {
    let spawned = 0;
    for (let i = 0; i < this.sparklePool.length && spawned < count; i++) {
      const p = this.sparklePool[i];
      if (p.active) continue;
      p.active = true;
      const angle = Math.random() * Math.PI * 2;
      const r = 0.45 + Math.random() * 3.4;
      p.px = this.centerX + Math.cos(angle) * r;
      p.py = this.centerY + Math.random() * 1.6;
      p.pz = this.centerZ + Math.sin(angle) * r;
      p.vx = Math.cos(angle) * (0.35 + Math.random() * 1.1);
      p.vy = 1.4 + Math.random() * 2.4;
      p.vz = Math.sin(angle) * (0.35 + Math.random() * 1.1);
      p.rx = 0;
      p.ry = Math.random() * Math.PI;
      p.rz = Math.random() * Math.PI;
      p.rvx = 0;
      p.rvy = (Math.random() - 0.5) * 4;
      p.rvz = (Math.random() - 0.5) * 4;
      const s = 0.6 + Math.random() * 0.95;
      p.scaleX = s;
      p.scaleY = s;
      p.scaleZ = s;
      p.life = 0;
      p.maxLife = 1.3 + Math.random() * 1.2;
      p.gravity = -0.32;
      p.drag = 0.97;
      p.swayAmp = 0.5;
      p.swayFreq = 4.2;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = true;
      spawned++;
    }
  }
  spawnOverheadShower(confettiCount = 12) {
    let spawned = 0;
    for (let i = 0; i < this.confettiPool.length && spawned < confettiCount; i++) {
      const p = this.confettiPool[i];
      if (p.active) continue;
      p.active = true;
      p.px = this.centerX + (Math.random() - 0.5) * 8.4;
      p.py = this.centerY + 3.4 + Math.random() * 2.4;
      p.pz = this.centerZ + (Math.random() - 0.5) * 4.8;
      p.vx = (Math.random() - 0.5) * 1.1;
      p.vy = -0.55 - Math.random() * 0.9;
      p.vz = (Math.random() - 0.5) * 1.1;
      p.rx = Math.random() * 6;
      p.ry = Math.random() * 6;
      p.rz = Math.random() * 6;
      p.rvx = (Math.random() - 0.5) * 10;
      p.rvy = (Math.random() - 0.5) * 10;
      p.rvz = (Math.random() - 0.5) * 10;
      const s = 0.8 + Math.random() * 0.8;
      p.scaleX = s;
      p.scaleY = s * 0.78;
      p.scaleZ = 1;
      p.life = 0;
      p.maxLife = 3.2 + Math.random() * 1.6;
      p.gravity = 1.15;
      p.drag = 0.985;
      p.swayAmp = 1.1 + Math.random() * 1.1;
      p.swayFreq = 2.8 + Math.random() * 2.2;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = false;
      spawned++;
    }
    this.spawnStarHalo(2);
    this.spawnSparkleFountain(5);
  }
  updatePool(pool, mesh, dt, elapsed) {
    let activeCount = 0;
    const dragPow = dt * 60;
    const floorLimit = CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.45;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      const d = Math.pow(p.drag, dragPow);
      p.vx *= d;
      p.vz *= d;
      p.vy = Math.max(-2.4, p.vy - p.gravity * dt);
      const sway = p.swayAmp > 0 ? Math.sin(p.life * p.swayFreq + p.phase) * p.swayAmp : 0;
      p.px += (p.vx + sway) * dt;
      p.py += p.vy * dt;
      p.pz += (p.vz + sway * 0.45) * dt;
      if (p.py < floorLimit && p.vy < 0) {
        p.py = floorLimit;
        p.vy = 0;
        p.vx *= 0.85;
        p.vz *= 0.85;
        p.rvx *= 0.8;
        p.rvy *= 0.8;
        p.rvz *= 0.8;
      }
      p.rx += p.rvx * dt;
      p.ry += p.rvy * dt;
      p.rz += p.rvz * dt;
      const t = p.life / p.maxLife;
      const fadeIn = Math.min(1, p.life / 0.12);
      const fadeOut = t > 0.72 ? Math.max(0.01, (1 - t) / 0.28) : 1;
      let env = fadeIn * fadeOut;
      if (p.twinkle) {
        env *= 0.58 + 0.42 * Math.sin(elapsed * 14 + p.phase);
      }
      this.dummy.position.set(p.px, p.py, p.pz);
      this.dummy.rotation.set(p.rx, p.ry, p.rz);
      this.dummy.scale.set(
        Math.max(5e-3, p.scaleX * env),
        Math.max(5e-3, p.scaleY * env),
        Math.max(5e-3, p.scaleZ * env)
      );
      this.dummy.updateMatrix();
      mesh.setMatrixAt(activeCount++, this.dummy.matrix);
    }
    mesh.count = activeCount;
    mesh.visible = activeCount > 0;
    if (activeCount > 0) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  /**
   * Advances the finale effects. Returns true on frames where a periodic stage cannon volley fires
   * so the caller can play a synchronized confetti pop SFX.
   */
  update(dt, elapsed) {
    if (!this.active) return false;
    this.finaleTime += dt;
    let cannonFired = false;
    this.volleyTimer -= dt;
    if (this.volleyTimer <= 0) {
      this.volleyTimer = 1.55;
      const side = this.volleySide;
      this.volleySide = -this.volleySide;
      this.spawnCannonBurst(side, 68, 16);
      this.spawnStarHalo(26);
      this.spawnSparkleFountain(28);
      cannonFired = true;
    }
    this.showerTimer -= dt;
    if (this.showerTimer <= 0) {
      this.showerTimer = 0.14;
      this.spawnOverheadShower(12);
    }
    this.pulseTimer -= dt;
    if (this.pulseTimer <= 0) {
      this.pulseTimer = 1.25;
      this.triggerPulseRing();
    }
    const floorGrow = Math.min(1, this.finaleTime / 0.45);
    const easeOutBack = 1 - Math.pow(1 - floorGrow, 3);
    const pulse = 1 + Math.sin(this.finaleTime * 5.2) * 0.05;
    this.stageFloorMesh.scale.setScalar(easeOutBack * pulse);
    this.stageFloorMesh.rotation.z = this.finaleTime * 0.42;
    this.stageFloorMat.opacity = 0.78 + Math.sin(this.finaleTime * 6) * 0.16;
    for (let i = 0; i < this.pulseRings.length; i++) {
      const r = this.pulseRings[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.duration) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const u = r.age / r.duration;
      const scale = 0.55 + u * 4.2;
      r.mesh.scale.setScalar(scale);
      r.mat.opacity = (1 - u) * (1 - u) * 0.75;
    }
    const beamFadeIn = Math.min(1, this.finaleTime / 0.5);
    for (let i = 0; i < this.spotlights.length; i++) {
      const s = this.spotlights[i];
      const sweep = Math.sin(this.finaleTime * s.sweepFreq + s.phase) * s.sweepAmp;
      const swayZ = Math.cos(this.finaleTime * (s.sweepFreq * 0.75) + s.phase) * 0.14;
      s.pivot.rotation.set(s.baseYaw + swayZ, 0, s.basePitch + sweep);
      s.mat.opacity = beamFadeIn * (0.24 + 0.1 * Math.sin(this.finaleTime * 3.8 + s.phase));
    }
    const beat = 0.5 + 0.5 * Math.sin(this.finaleTime * 6.2);
    this.stageLight.intensity = 3.2 + beat * 2.2;
    this.stageLight.color.setHSL((0.92 + Math.sin(this.finaleTime * 0.8) * 0.08 + 1) % 1, 0.75, 0.72);
    this.updatePool(this.confettiPool, this.confettiMesh, dt, elapsed);
    this.updatePool(this.starPool, this.starMesh, dt, elapsed);
    this.updatePool(this.sparklePool, this.sparkleMesh, dt, elapsed);
    this.updatePool(this.streamerPool, this.streamerMesh, dt, elapsed);
    return cannonFired;
  }
};

// src/gems.ts
import * as THREE4 from "three";
var MOLE_CYCLE_PERIOD = 2;
var MOLE_TELEGRAPH_START = 1;
var MOLE_POP_START = 1.3;
var MOLE_POP_DURATION = MOLE_CYCLE_PERIOD - MOLE_POP_START;
var MAX_SPARKLES2 = 96;
var VISIBLE_RANGE_Y = 18;
var GEM_THEMES = [
  { color: 58879, points: 100, scale: 1 },
  // Cyan sapphire
  { color: 16722565, points: 100, scale: 1 },
  // Pink ruby
  { color: 3462041, points: 100, scale: 1 },
  // Emerald green
  { color: 16765990, points: 200, scale: 1.18 }
  // Rare star gold
];
var GemMoleManager = class {
  spots = [];
  group = new THREE4.Group();
  dummy = new THREE4.Object3D();
  tmpColor = new THREE4.Color();
  // Instanced meshes (6 draw calls total for ALL 22 gems, halos, burrows, warning rings, and moles!)
  gemInstanced = null;
  haloInstanced = null;
  holeInstanced = null;
  rimInstanced = null;
  warnRingInstanced = null;
  moleInstanced = null;
  sparkleInstanced;
  sparklePool = [];
  _gemsCollected = 0;
  _activePoppedMoles = 0;
  constructor(scene) {
    scene.add(this.group);
    const sparkleGeo = new THREE4.OctahedronGeometry(0.12, 0);
    const sparkleMat = new THREE4.MeshBasicMaterial({ color: 16777215 });
    this.sparkleInstanced = new THREE4.InstancedMesh(sparkleGeo, sparkleMat, MAX_SPARKLES2);
    this.sparkleInstanced.frustumCulled = false;
    this.sparkleInstanced.count = 0;
    this.sparkleInstanced.visible = false;
    for (let i = 0; i < MAX_SPARKLES2; i++) {
      this.tmpColor.setHex(16765990);
      this.sparkleInstanced.setColorAt(i, this.tmpColor);
      this.sparklePool.push({
        active: false,
        px: 0,
        py: 0,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        rvx: 0,
        rvy: 0,
        rvz: 0,
        baseScale: 1,
        life: 0,
        maxLife: 0.6,
        colorHex: 16765990
      });
    }
    if (this.sparkleInstanced.instanceColor) {
      this.sparkleInstanced.instanceColor.needsUpdate = true;
    }
    this.group.add(this.sparkleInstanced);
  }
  async load(loader, gradientMap) {
    const [gemGltf, moleGltf] = await Promise.all([
      loader.loadAsync("assets/models/gem.glb"),
      loader.loadAsync("assets/models/mole.glb")
    ]);
    const layoutCoords = [
      // [x, y, themeIndex]
      [0, 2.7, 0],
      [-1.9, 4.5, 1],
      [2.1, 6.2, 2],
      [-0.4, 8.2, 0],
      [2.8, 10.1, 3],
      // Gold
      [-2.7, 11.8, 1],
      [0.6, 13.7, 2],
      [-1.5, 15.6, 0],
      [2.4, 17.5, 1],
      [-0.2, 19.4, 3],
      // Gold
      [-3.1, 21.3, 2],
      [1.4, 23.1, 0],
      [-1.8, 25, 1],
      [2.9, 26.9, 2],
      [0, 28.8, 3],
      // Gold
      [-2.5, 30.7, 0],
      [1.8, 32.5, 1],
      [-0.7, 34.4, 2],
      [2.6, 36.2, 0],
      [-2.4, 38.1, 3],
      // Gold
      [0.8, 40, 1],
      [-0.9, 42.1, 2],
      [2.2, 44.2, 0],
      [-2.1, 46.2, 1],
      [0.3, 48.2, 3],
      // Gold
      [3, 50.2, 2],
      [-1.4, 52.2, 0],
      [1.9, 54.2, 1],
      [-2.9, 56.2, 2],
      [-0.1, 58.2, 3],
      // Gold
      [2.5, 60.2, 0],
      [-1.7, 62.2, 1],
      [0.9, 64.2, 2],
      [-2.8, 66.2, 0],
      [2.3, 68.2, 3],
      // Gold
      [-0.6, 70.2, 1],
      [2.9, 72.2, 2],
      [-2.2, 74.2, 0],
      [1.2, 76.2, 1],
      [-0.3, 78.2, 3],
      // Gold
      [-3, 80.2, 2],
      [2.4, 82.2, 0],
      [-1.5, 84.3, 1],
      [0.7, 86.5, 3]
      // Final summit Gold
    ];
    const maxSpots = layoutCoords.length;
    const gemMeshes = [];
    gemGltf.scene.traverse((obj) => {
      if (obj.isMesh) gemMeshes.push(obj);
    });
    const gemGeo = mergeMeshesToVertexColorGeometry(gemMeshes, gemGltf.scene) ?? new THREE4.OctahedronGeometry(0.32, 0);
    gemGeo.deleteAttribute("color");
    for (let i = 0; i < gemMeshes.length; i++) {
      gemMeshes[i].geometry.dispose();
      const mat = gemMeshes[i].material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    }
    const moleMeshes = [];
    moleGltf.scene.traverse((obj) => {
      if (obj.isMesh) moleMeshes.push(obj);
    });
    const moleGeo = mergeMeshesToVertexColorGeometry(moleMeshes, moleGltf.scene) ?? new THREE4.SphereGeometry(0.35, 10, 8);
    for (let i = 0; i < moleMeshes.length; i++) {
      moleMeshes[i].geometry.dispose();
      const mat = moleMeshes[i].material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    }
    const gemMat = new THREE4.MeshToonMaterial({
      color: 16777215,
      emissive: 3359061,
      emissiveIntensity: 0.35,
      gradientMap
    });
    this.gemInstanced = new THREE4.InstancedMesh(gemGeo, gemMat, maxSpots);
    this.gemInstanced.frustumCulled = false;
    this.gemInstanced.count = 0;
    this.group.add(this.gemInstanced);
    const haloGeo = new THREE4.TorusGeometry(0.42, 0.032, 6, 16);
    const haloMat = new THREE4.MeshBasicMaterial({
      color: 16777215,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });
    this.haloInstanced = new THREE4.InstancedMesh(haloGeo, haloMat, maxSpots);
    this.haloInstanced.frustumCulled = false;
    this.haloInstanced.count = 0;
    this.group.add(this.haloInstanced);
    const holeGeo = new THREE4.CircleGeometry(0.42, 14);
    const holeMat = new THREE4.MeshBasicMaterial({ color: 1708044 });
    this.holeInstanced = new THREE4.InstancedMesh(holeGeo, holeMat, maxSpots);
    this.holeInstanced.frustumCulled = false;
    this.holeInstanced.count = 0;
    this.holeInstanced.visible = false;
    this.group.add(this.holeInstanced);
    const rimGeo = new THREE4.TorusGeometry(0.43, 0.1, 6, 14);
    const rimMat = new THREE4.MeshToonMaterial({ color: 9132604, gradientMap });
    this.rimInstanced = new THREE4.InstancedMesh(rimGeo, rimMat, maxSpots);
    this.rimInstanced.frustumCulled = false;
    this.rimInstanced.count = 0;
    this.rimInstanced.visible = false;
    this.group.add(this.rimInstanced);
    const warnRingGeo = new THREE4.RingGeometry(0.48, 0.64, 16);
    const warnRingMat = new THREE4.MeshBasicMaterial({
      color: 16722762,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    this.warnRingInstanced = new THREE4.InstancedMesh(warnRingGeo, warnRingMat, maxSpots);
    this.warnRingInstanced.frustumCulled = false;
    this.warnRingInstanced.count = 0;
    this.warnRingInstanced.visible = false;
    this.group.add(this.warnRingInstanced);
    const moleMat = new THREE4.MeshToonMaterial({ vertexColors: true, gradientMap });
    this.moleInstanced = new THREE4.InstancedMesh(moleGeo, moleMat, maxSpots);
    this.moleInstanced.frustumCulled = false;
    this.moleInstanced.count = 0;
    this.moleInstanced.visible = false;
    this.group.add(this.moleInstanced);
    for (let i = 0; i < layoutCoords.length; i++) {
      const [x, y, themeIdx] = layoutCoords[i];
      const theme = GEM_THEMES[themeIdx];
      this.spots.push({
        id: i + 1,
        x,
        y,
        points: theme.points,
        colorHex: theme.color,
        baseScale: theme.scale,
        phase: i * 0.85,
        state: "gem",
        cycleTimer: 0,
        emergeAmount: 0,
        popSoundPlayed: false
      });
    }
  }
  reset() {
    this._gemsCollected = 0;
    this._activePoppedMoles = 0;
    for (let i = 0; i < this.spots.length; i++) {
      const s = this.spots[i];
      s.state = "gem";
      s.cycleTimer = 0;
      s.emergeAmount = 0;
      s.popSoundPlayed = false;
    }
    if (this.holeInstanced) {
      this.holeInstanced.count = 0;
      this.holeInstanced.visible = false;
    }
    if (this.rimInstanced) {
      this.rimInstanced.count = 0;
      this.rimInstanced.visible = false;
    }
    if (this.warnRingInstanced) {
      this.warnRingInstanced.count = 0;
      this.warnRingInstanced.visible = false;
    }
    if (this.moleInstanced) {
      this.moleInstanced.count = 0;
      this.moleInstanced.visible = false;
    }
    for (let i = 0; i < this.sparklePool.length; i++) {
      this.sparklePool[i].active = false;
    }
    this.sparkleInstanced.count = 0;
    this.sparkleInstanced.visible = false;
  }
  get totalGems() {
    return this.spots.length;
  }
  get gemsCollected() {
    return this._gemsCollected;
  }
  get activePoppedMoles() {
    return this._activePoppedMoles;
  }
  spawnGemSparkles(x, y, z, colorHex) {
    let spawned = 0;
    for (let i = 0; i < this.sparklePool.length && spawned < 18; i++) {
      const p = this.sparklePool[i];
      if (p.active) continue;
      p.active = true;
      p.px = x;
      p.py = y;
      p.pz = z;
      const angle = spawned / 18 * Math.PI * 2 + Math.random() * 0.35;
      const speed = 2 + Math.random() * 3.2;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed + 1.2;
      p.vz = 1 + Math.random() * 2.4;
      p.rx = Math.random() * 6;
      p.ry = Math.random() * 6;
      p.rz = Math.random() * 6;
      p.rvx = (Math.random() - 0.5) * 14;
      p.rvy = (Math.random() - 0.5) * 14;
      p.rvz = (Math.random() - 0.5) * 14;
      p.baseScale = 0.7 + Math.random() * 0.75;
      p.life = 0;
      p.maxLife = 0.48 + Math.random() * 0.25;
      p.colorHex = spawned % 3 === 0 ? 16777215 : colorHex;
      spawned++;
    }
  }
  updateSparkles(dt) {
    let activeCount = 0;
    for (let i = 0; i < this.sparklePool.length; i++) {
      const p = this.sparklePool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy -= 5.2 * dt;
      p.px += p.vx * dt;
      p.py += p.vy * dt;
      p.pz += p.vz * dt;
      p.rx += p.rvx * dt;
      p.ry += p.rvy * dt;
      p.rz += p.rvz * dt;
      const s = p.baseScale * Math.max(0.01, 1 - p.life / p.maxLife);
      this.dummy.position.set(p.px, p.py, p.pz);
      this.dummy.rotation.set(p.rx, p.ry, p.rz);
      this.dummy.scale.setScalar(s);
      this.dummy.updateMatrix();
      this.sparkleInstanced.setMatrixAt(activeCount, this.dummy.matrix);
      this.tmpColor.setHex(p.colorHex);
      this.sparkleInstanced.setColorAt(activeCount, this.tmpColor);
      activeCount++;
    }
    this.sparkleInstanced.count = activeCount;
    this.sparkleInstanced.visible = activeCount > 0;
    if (activeCount > 0) {
      this.sparkleInstanced.instanceMatrix.needsUpdate = true;
      if (this.sparkleInstanced.instanceColor) {
        this.sparkleInstanced.instanceColor.needsUpdate = true;
      }
    }
  }
  update(dt, elapsed, gameplayActive, playerX, playerY, onGemCollected, onMolePop, onMoleHit) {
    const playerCenterY = playerY + 0.85;
    let gemCount = 0;
    let burrowCount = 0;
    let warnCount = 0;
    let moleCount = 0;
    let poppedMoles = 0;
    for (let i = 0; i < this.spots.length; i++) {
      const s = this.spots[i];
      const distY = Math.abs(s.y - playerY);
      const inView = distY <= VISIBLE_RANGE_Y;
      if (s.state === "gem") {
        if (gameplayActive && distY < 2.2) {
          const dx = s.x - playerX;
          const dy = s.y - playerCenterY;
          const pickupRadius = 0.88;
          if (dx * dx + dy * dy < pickupRadius * pickupRadius) {
            s.state = "mole_trap";
            s.cycleTimer = 0;
            s.emergeAmount = 0;
            s.popSoundPlayed = false;
            this._gemsCollected++;
            this.spawnGemSparkles(s.x, s.y, CLIFF_CONSTANTS.PLAYER_Z + 0.12, s.colorHex);
            onGemCollected(s.x, s.y, s.points, s.colorHex);
          }
        }
        if (s.state === "gem") {
          if (inView && this.gemInstanced && this.haloInstanced) {
            const bobY = s.y + Math.sin(elapsed * 3.2 + s.phase) * 0.11;
            const z = CLIFF_CONSTANTS.PLAYER_Z + 0.04;
            this.dummy.position.set(s.x, bobY, z);
            this.dummy.rotation.set(0, elapsed * 2.3 + s.phase, 0);
            this.dummy.scale.setScalar(s.baseScale);
            this.dummy.updateMatrix();
            this.gemInstanced.setMatrixAt(gemCount, this.dummy.matrix);
            this.tmpColor.setHex(s.colorHex);
            this.gemInstanced.setColorAt(gemCount, this.tmpColor);
            const pulse = 0.94 + Math.sin(elapsed * 4.5 + s.phase) * 0.08;
            this.dummy.rotation.set(0, 0, -elapsed * 1.8 + s.phase);
            this.dummy.scale.setScalar(pulse * s.baseScale);
            this.dummy.updateMatrix();
            this.haloInstanced.setMatrixAt(gemCount, this.dummy.matrix);
            this.haloInstanced.setColorAt(gemCount, this.tmpColor);
            gemCount++;
          }
          continue;
        }
      }
      if (gameplayActive) {
        s.cycleTimer += dt;
        if (s.cycleTimer >= MOLE_CYCLE_PERIOD) {
          s.cycleTimer -= MOLE_CYCLE_PERIOD;
          s.popSoundPlayed = false;
        }
      }
      let bx = s.x;
      let by = s.y;
      const bz = CLIFF_CONSTANTS.CLIFF_Z + 0.03;
      if (s.cycleTimer < MOLE_TELEGRAPH_START) {
        s.emergeAmount = 0;
      } else if (s.cycleTimer < MOLE_POP_START) {
        const tProg = (s.cycleTimer - MOLE_TELEGRAPH_START) / (MOLE_POP_START - MOLE_TELEGRAPH_START);
        s.emergeAmount = 0;
        if (inView) {
          bx = s.x + Math.sin(elapsed * 58 + s.phase) * 0.045;
          by = s.y + Math.cos(elapsed * 52 + s.phase) * 0.03;
          if (this.warnRingInstanced) {
            const ringScale = 0.92 + Math.sin(tProg * Math.PI * 3) * 0.16;
            this.dummy.position.set(bx, by, bz + 0.05);
            this.dummy.rotation.set(0, 0, 0);
            this.dummy.scale.setScalar(ringScale);
            this.dummy.updateMatrix();
            this.warnRingInstanced.setMatrixAt(warnCount++, this.dummy.matrix);
          }
          if (this.moleInstanced) {
            this.dummy.position.set(bx, by, bz - 0.22 + tProg * 0.14);
            this.dummy.rotation.set(0, 0, 0);
            this.dummy.scale.setScalar(0.55 + tProg * 0.2);
            this.dummy.updateMatrix();
            this.moleInstanced.setMatrixAt(moleCount++, this.dummy.matrix);
          }
        }
      } else {
        const popElapsed = s.cycleTimer - MOLE_POP_START;
        const inTime = 0.12;
        const outTime = 0.14;
        let emerge = 1;
        if (popElapsed < inTime) {
          const u = popElapsed / inTime;
          emerge = 1 - (1 - u) * (1 - u);
        } else if (popElapsed > MOLE_POP_DURATION - outTime) {
          const u = Math.max(0, (MOLE_POP_DURATION - popElapsed) / outTime);
          emerge = u * u;
        }
        s.emergeAmount = emerge;
        if (emerge > 0.35) poppedMoles++;
        if (!s.popSoundPlayed && gameplayActive) {
          s.popSoundPlayed = true;
          if (distY < 11.5) {
            onMolePop();
          }
        }
        if (inView) {
          if (this.warnRingInstanced) {
            this.dummy.position.set(bx, by, bz + 0.05);
            this.dummy.rotation.set(0, 0, 0);
            this.dummy.scale.setScalar(1.06 + Math.sin(elapsed * 26) * 0.08);
            this.dummy.updateMatrix();
            this.warnRingInstanced.setMatrixAt(warnCount++, this.dummy.matrix);
          }
          if (this.moleInstanced && emerge > 0.02) {
            this.dummy.position.set(bx, by, bz + THREE4.MathUtils.lerp(-0.2, 0.48, emerge));
            this.dummy.rotation.set(
              0,
              Math.sin(elapsed * 16 + s.phase) * 0.16,
              Math.sin(elapsed * 22 + s.phase) * 0.12
            );
            this.dummy.scale.setScalar(0.68 + 0.34 * emerge);
            this.dummy.updateMatrix();
            this.moleInstanced.setMatrixAt(moleCount++, this.dummy.matrix);
          }
        }
        if (gameplayActive && emerge > 0.35 && distY < 2.2) {
          const dx = s.x - playerX;
          const dy = s.y - playerCenterY;
          const hitRadius = 0.7;
          if (dx * dx + dy * dy < hitRadius * hitRadius) {
            onMoleHit();
          }
        }
      }
      if (inView && this.holeInstanced && this.rimInstanced) {
        this.dummy.position.set(bx, by, bz + 0.01);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.holeInstanced.setMatrixAt(burrowCount, this.dummy.matrix);
        this.dummy.position.set(bx, by, bz + 0.03);
        this.dummy.updateMatrix();
        this.rimInstanced.setMatrixAt(burrowCount, this.dummy.matrix);
        burrowCount++;
      }
    }
    this._activePoppedMoles = poppedMoles;
    if (this.gemInstanced) {
      this.gemInstanced.count = gemCount;
      this.gemInstanced.visible = gemCount > 0;
      if (gemCount > 0) {
        this.gemInstanced.instanceMatrix.needsUpdate = true;
        if (this.gemInstanced.instanceColor) this.gemInstanced.instanceColor.needsUpdate = true;
      }
    }
    if (this.haloInstanced) {
      this.haloInstanced.count = gemCount;
      this.haloInstanced.visible = gemCount > 0;
      if (gemCount > 0) {
        this.haloInstanced.instanceMatrix.needsUpdate = true;
        if (this.haloInstanced.instanceColor) this.haloInstanced.instanceColor.needsUpdate = true;
      }
    }
    if (this.holeInstanced) {
      this.holeInstanced.count = burrowCount;
      this.holeInstanced.visible = burrowCount > 0;
      if (burrowCount > 0) this.holeInstanced.instanceMatrix.needsUpdate = true;
    }
    if (this.rimInstanced) {
      this.rimInstanced.count = burrowCount;
      this.rimInstanced.visible = burrowCount > 0;
      if (burrowCount > 0) this.rimInstanced.instanceMatrix.needsUpdate = true;
    }
    if (this.warnRingInstanced) {
      this.warnRingInstanced.count = warnCount;
      this.warnRingInstanced.visible = warnCount > 0;
      if (warnCount > 0) this.warnRingInstanced.instanceMatrix.needsUpdate = true;
    }
    if (this.moleInstanced) {
      this.moleInstanced.count = moleCount;
      this.moleInstanced.visible = moleCount > 0;
      if (moleCount > 0) this.moleInstanced.instanceMatrix.needsUpdate = true;
    }
    this.updateSparkles(dt);
  }
};

// src/hazards.ts
import * as THREE5 from "three";
var MAX_POOLED_HAZARDS = 12;
var MAX_DEBRIS = 48;
var MAX_CONFETTI2 = 160;
var CONFETTI_COLORS = [16722565, 54527, 16765990, 10942254, 16777215, 16748459];
function createWarningBadgeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.moveTo(64, 12);
  ctx.lineTo(116, 108);
  ctx.lineTo(12, 108);
  ctx.closePath();
  ctx.fillStyle = "#ff2244";
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#ffffff";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(57, 42, 14, 34);
  ctx.beginPath();
  ctx.arc(64, 91, 8, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE5.CanvasTexture(canvas);
  tex.colorSpace = THREE5.SRGBColorSpace;
  return tex;
}
var HazardManager = class {
  hazards = [];
  pool = [];
  scene;
  group = new THREE5.Group();
  warnBadgeTex;
  beamGeo;
  coreGeo;
  badgeGeo;
  shadowGeo;
  sharedBadgeMat;
  sharedShadowMat;
  // Instanced particle pools (1 draw call each, zero per-frame allocations)
  debrisInstanced;
  debrisPool = [];
  confettiInstanced;
  confettiPool = [];
  dummy = new THREE5.Object3D();
  spawnTimer = 0.8;
  nextId = 1;
  constructor(scene, gradientMap) {
    this.scene = scene;
    this.scene.add(this.group);
    this.warnBadgeTex = createWarningBadgeTexture();
    this.beamGeo = new THREE5.PlaneGeometry(0.95, 24);
    this.coreGeo = new THREE5.PlaneGeometry(0.16, 24);
    this.badgeGeo = new THREE5.PlaneGeometry(1.05, 1.05);
    this.shadowGeo = new THREE5.CircleGeometry(0.75, 12);
    this.sharedBadgeMat = new THREE5.MeshBasicMaterial({
      map: this.warnBadgeTex,
      transparent: true,
      depthWrite: false
    });
    this.sharedShadowMat = new THREE5.MeshBasicMaterial({
      color: 988970,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    });
    const debrisGeo = new THREE5.DodecahedronGeometry(0.18, 0);
    const debrisMat = new THREE5.MeshToonMaterial({ color: 6583435, gradientMap });
    this.debrisInstanced = new THREE5.InstancedMesh(debrisGeo, debrisMat, MAX_DEBRIS);
    this.debrisInstanced.frustumCulled = false;
    this.debrisInstanced.count = 0;
    this.debrisInstanced.visible = false;
    this.group.add(this.debrisInstanced);
    for (let i = 0; i < MAX_DEBRIS; i++) {
      this.debrisPool.push({
        active: false,
        px: 0,
        py: 0,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        rvx: 0,
        rvy: 0,
        rvz: 0,
        baseScale: 1,
        life: 0,
        maxLife: 1,
        gravity: 16
      });
    }
    const confettiGeo = new THREE5.PlaneGeometry(0.26, 0.26);
    const confettiMat = new THREE5.MeshBasicMaterial({ color: 16777215, side: THREE5.DoubleSide });
    this.confettiInstanced = new THREE5.InstancedMesh(confettiGeo, confettiMat, MAX_CONFETTI2);
    this.confettiInstanced.frustumCulled = false;
    this.confettiInstanced.count = 0;
    this.confettiInstanced.visible = false;
    const tmpCol = new THREE5.Color();
    for (let i = 0; i < MAX_CONFETTI2; i++) {
      tmpCol.setHex(CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
      this.confettiInstanced.setColorAt(i, tmpCol);
      this.confettiPool.push({
        active: false,
        px: 0,
        py: 0,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        rvx: 0,
        rvy: 0,
        rvz: 0,
        baseScale: 1,
        life: 0,
        maxLife: 1,
        gravity: 3.4
      });
    }
    if (this.confettiInstanced.instanceColor) {
      this.confettiInstanced.instanceColor.needsUpdate = true;
    }
    this.group.add(this.confettiInstanced);
  }
  async load(loader, texLoader, gradientMap) {
    const [boulderGltf, boulderTex] = await Promise.all([
      loader.loadAsync("assets/models/boulder.glb"),
      texLoader.loadAsync("assets/textures/boulder_rock.png")
    ]);
    boulderTex.colorSpace = THREE5.SRGBColorSpace;
    boulderTex.wrapS = THREE5.RepeatWrapping;
    boulderTex.wrapT = THREE5.RepeatWrapping;
    boulderTex.minFilter = THREE5.LinearMipmapNearestFilter;
    const rockMat = new THREE5.MeshToonMaterial({
      map: boulderTex,
      color: new THREE5.Color(13358561),
      gradientMap
    });
    boulderGltf.scene.traverse((obj) => {
      if (obj.isMesh) {
        const m = obj;
        m.material = rockMat;
        m.castShadow = false;
        m.receiveShadow = false;
      }
    });
    for (let i = 0; i < MAX_POOLED_HAZARDS; i++) {
      const warnGroup = new THREE5.Group();
      const warnBeamMat = new THREE5.MeshBasicMaterial({
        color: 16711723,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        side: THREE5.DoubleSide
      });
      const beam = new THREE5.Mesh(this.beamGeo, warnBeamMat);
      beam.position.set(0, 0, 0.08);
      warnGroup.add(beam);
      const warnCoreMat = new THREE5.MeshBasicMaterial({
        color: 16731501,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        side: THREE5.DoubleSide
      });
      const core = new THREE5.Mesh(this.coreGeo, warnCoreMat);
      core.position.set(0, 0, 0.1);
      warnGroup.add(core);
      const warnBadge = new THREE5.Mesh(this.badgeGeo, this.sharedBadgeMat);
      warnBadge.position.set(0, 2.1, 0.25);
      warnGroup.add(warnBadge);
      warnGroup.visible = false;
      this.group.add(warnGroup);
      const boulderMesh = boulderGltf.scene.clone(true);
      boulderMesh.visible = false;
      this.group.add(boulderMesh);
      const shadowMesh = new THREE5.Mesh(this.shadowGeo, this.sharedShadowMat);
      shadowMesh.visible = false;
      this.group.add(shadowMesh);
      this.pool.push({
        id: 0,
        active: false,
        x: 0,
        y: 0,
        radius: 0.75,
        speed: 15,
        state: "warning",
        warningTotal: 1,
        warningLeft: 1,
        rotSpeedX: 0,
        rotSpeedY: 0,
        rotSpeedZ: 0,
        warnGroup,
        warnBeamMat,
        warnCoreMat,
        warnBadge,
        boulderMesh,
        shadowMesh,
        hitPlayer: false
      });
    }
  }
  clear() {
    for (let i = 0; i < this.hazards.length; i++) {
      this.releaseHazard(this.hazards[i]);
    }
    this.hazards.length = 0;
    for (let i = 0; i < this.debrisPool.length; i++) {
      this.debrisPool[i].active = false;
    }
    this.debrisInstanced.count = 0;
    this.debrisInstanced.visible = false;
    for (let i = 0; i < this.confettiPool.length; i++) {
      this.confettiPool[i].active = false;
    }
    this.confettiInstanced.count = 0;
    this.confettiInstanced.visible = false;
    this.spawnTimer = 0.65;
  }
  acquireHazard() {
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active) {
        this.pool[i].active = true;
        return this.pool[i];
      }
    }
    return null;
  }
  releaseHazard(h) {
    h.active = false;
    h.warnGroup.visible = false;
    h.boulderMesh.visible = false;
    h.shadowMesh.visible = false;
  }
  getNearestDangerDirection(playerX) {
    let closestDx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < this.hazards.length; i++) {
      const h = this.hazards[i];
      const dist = Math.abs(h.x - playerX);
      if (dist < bestDist) {
        bestDist = dist;
        closestDx = h.x - playerX;
      }
    }
    if (bestDist > 2.2) {
      return playerX >= 0 ? -1 : 1;
    }
    if (Math.abs(closestDx) < 0.15) {
      return playerX >= 0 ? -1 : 1;
    }
    return closestDx > 0 ? -1 : 1;
  }
  pickSpawnX(playerX, diff) {
    const halfW = CLIFF_CONSTANTS.HALF_PLAY_WIDTH - 0.15;
    for (let attempt = 0; attempt < 8; attempt++) {
      let x;
      if (attempt === 0 && Math.random() < diff.aimedBias) {
        x = THREE5.MathUtils.clamp(playerX + (Math.random() - 0.5) * 1.4, -halfW, halfW);
      } else {
        x = (Math.random() * 2 - 1) * halfW;
      }
      let tooClose = false;
      for (let i = 0; i < this.hazards.length; i++) {
        const h = this.hazards[i];
        if (h.state === "warning" && Math.abs(h.x - x) < 1.55) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) return x;
    }
    return (Math.random() * 2 - 1) * halfW;
  }
  spawnHazard(playerX, playerY, diff, onWarn) {
    const h = this.acquireHazard();
    if (!h) return;
    const x = this.pickSpawnX(playerX, diff);
    const radius = diff.rockRadius * (0.9 + Math.random() * 0.22);
    const startY = Math.min(CLIFF_CONSTANTS.SUMMIT_HEIGHT + 9.5, playerY + 13.5);
    h.id = this.nextId++;
    h.x = x;
    h.y = startY;
    h.radius = radius;
    h.speed = diff.rockSpeed * (0.94 + Math.random() * 0.14);
    h.state = "warning";
    h.warningTotal = diff.warningTime;
    h.warningLeft = diff.warningTime;
    h.rotSpeedX = (Math.random() - 0.5) * 7;
    h.rotSpeedY = (Math.random() - 0.5) * 6;
    h.rotSpeedZ = (Math.random() - 0.5) * 8;
    h.hitPlayer = false;
    h.warnGroup.position.set(x, playerY + 2.5, CLIFF_CONSTANTS.CLIFF_Z);
    h.warnGroup.visible = true;
    h.warnBadge.visible = true;
    h.warnBeamMat.opacity = 0.42;
    h.warnCoreMat.opacity = 0.95;
    h.boulderMesh.scale.setScalar(radius / 0.85);
    h.boulderMesh.position.set(x, startY, CLIFF_CONSTANTS.PLAYER_Z + 0.12);
    h.boulderMesh.rotation.set(0, 0, 0);
    h.boulderMesh.visible = false;
    h.shadowMesh.scale.setScalar(radius / 0.72);
    h.shadowMesh.position.set(x, startY, CLIFF_CONSTANTS.CLIFF_Z + 0.07);
    h.shadowMesh.visible = false;
    this.hazards.push(h);
    onWarn();
  }
  spawnRockShatter(x, y, z) {
    let spawned = 0;
    for (let i = 0; i < this.debrisPool.length && spawned < 12; i++) {
      const p = this.debrisPool[i];
      if (p.active) continue;
      p.active = true;
      p.px = x;
      p.py = y;
      p.pz = z;
      p.vx = (Math.random() - 0.5) * 7.5;
      p.vy = 2 + Math.random() * 4.5;
      p.vz = 1.2 + Math.random() * 4.5;
      p.rx = Math.random() * 6;
      p.ry = Math.random() * 6;
      p.rz = Math.random() * 6;
      p.rvx = (Math.random() - 0.5) * 14;
      p.rvy = (Math.random() - 0.5) * 14;
      p.rvz = (Math.random() - 0.5) * 14;
      p.baseScale = 0.6 + Math.random() * 0.9;
      p.life = 0;
      p.maxLife = 0.7 + Math.random() * 0.4;
      p.gravity = 16;
      spawned++;
    }
  }
  spawnSummitConfetti(x, y, z, count = 64) {
    let spawned = 0;
    for (let i = 0; i < this.confettiPool.length && spawned < count; i++) {
      const p = this.confettiPool[i];
      if (p.active) continue;
      p.active = true;
      p.px = x + (Math.random() - 0.5) * 3.8;
      p.py = y + 0.8 + Math.random() * 2.2;
      p.pz = z + (Math.random() - 0.5) * 2.4;
      const angle = Math.random() * Math.PI * 2;
      const spread = 1.4 + Math.random() * 3.6;
      p.vx = Math.cos(angle) * spread;
      p.vy = 3.8 + Math.random() * 5.2;
      p.vz = Math.sin(angle) * spread;
      p.rx = Math.random() * 6;
      p.ry = Math.random() * 6;
      p.rz = Math.random() * 6;
      p.rvx = (Math.random() - 0.5) * 11;
      p.rvy = (Math.random() - 0.5) * 11;
      p.rvz = (Math.random() - 0.5) * 11;
      p.baseScale = 0.75 + Math.random() * 0.75;
      p.life = 0;
      p.maxLife = 2 + Math.random() * 1.4;
      p.gravity = 3.2;
      spawned++;
    }
  }
  updateParticlePool(pool, instanced, dt) {
    let activeCount = 0;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy -= p.gravity * dt;
      p.px += p.vx * dt;
      p.py += p.vy * dt;
      p.pz += p.vz * dt;
      p.rx += p.rvx * dt;
      p.ry += p.rvy * dt;
      p.rz += p.rvz * dt;
      const s = p.baseScale * Math.max(0.01, 1 - p.life / p.maxLife);
      this.dummy.position.set(p.px, p.py, p.pz);
      this.dummy.rotation.set(p.rx, p.ry, p.rz);
      this.dummy.scale.setScalar(s);
      this.dummy.updateMatrix();
      instanced.setMatrixAt(activeCount++, this.dummy.matrix);
    }
    instanced.count = activeCount;
    instanced.visible = activeCount > 0;
    if (activeCount > 0) {
      instanced.instanceMatrix.needsUpdate = true;
    }
  }
  update(dt, elapsed, spawningEnabled, playerX, playerY, diff, onWarn, onPlayerHit) {
    if (spawningEnabled && playerY < CLIFF_CONSTANTS.SUMMIT_HEIGHT - 1.5) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.hazards.length < diff.maxActiveRocks) {
        this.spawnHazard(playerX, playerY, diff, onWarn);
        const progress = THREE5.MathUtils.clamp(playerY / CLIFF_CONSTANTS.SUMMIT_HEIGHT, 0, 1);
        const interval = THREE5.MathUtils.lerp(diff.spawnInterval, diff.minSpawnInterval, progress);
        this.spawnTimer = interval * (0.85 + Math.random() * 0.3);
      }
    }
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.state === "warning") {
        h.warningLeft -= dt;
        h.warnGroup.position.y = playerY + 2.5;
        const urgency = 1 - Math.max(0, h.warningLeft / h.warningTotal);
        const pulseSpeed = 10 + urgency * 24;
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * pulseSpeed);
        h.warnBeamMat.opacity = 0.22 + pulse * (0.28 + urgency * 0.22);
        h.warnCoreMat.opacity = 0.55 + pulse * 0.45;
        const badgeScale = 0.85 + pulse * 0.28 + urgency * 0.2;
        h.warnBadge.scale.setScalar(badgeScale);
        if (h.warningLeft <= 0) {
          h.state = "falling";
          h.y = Math.min(CLIFF_CONSTANTS.SUMMIT_HEIGHT + 9, playerY + 13.5);
          h.boulderMesh.position.set(h.x, h.y, CLIFF_CONSTANTS.PLAYER_Z + 0.12);
          h.boulderMesh.visible = true;
          h.shadowMesh.position.set(h.x, h.y, CLIFF_CONSTANTS.CLIFF_Z + 0.07);
          h.shadowMesh.visible = true;
          h.warnBadge.visible = false;
          h.warnBeamMat.opacity = 0.16;
          h.warnCoreMat.opacity = 0.3;
        }
      } else {
        h.y -= h.speed * dt;
        h.boulderMesh.position.y = h.y;
        h.boulderMesh.rotation.x += h.rotSpeedX * dt;
        h.boulderMesh.rotation.y += h.rotSpeedY * dt;
        h.boulderMesh.rotation.z += h.rotSpeedZ * dt;
        h.shadowMesh.position.y = h.y;
        if (h.warnGroup.visible) {
          h.warnBeamMat.opacity = Math.max(0, h.warnBeamMat.opacity - dt * 0.35);
          h.warnCoreMat.opacity = Math.max(0, h.warnCoreMat.opacity - dt * 0.6);
          if (h.warnBeamMat.opacity <= 5e-3 && h.warnCoreMat.opacity <= 5e-3) {
            h.warnGroup.visible = false;
          }
        }
        if (!h.hitPlayer && spawningEnabled) {
          const dx = h.x - playerX;
          const dy = h.y - (playerY + 0.85);
          const hitDist = h.radius * 0.76 + 0.38;
          if (dx * dx + dy * dy < hitDist * hitDist) {
            h.hitPlayer = true;
            this.spawnRockShatter(h.x, h.y, CLIFF_CONSTANTS.PLAYER_Z + 0.2);
            onPlayerHit(h);
            this.releaseHazard(h);
            this.hazards.splice(i, 1);
            continue;
          }
        }
        if (h.y < Math.min(-4, playerY - 12)) {
          this.releaseHazard(h);
          this.hazards.splice(i, 1);
        }
      }
    }
    this.updateParticlePool(this.debrisPool, this.debrisInstanced, dt);
    this.updateParticlePool(this.confettiPool, this.confettiInstanced, dt);
  }
};

// src/platform.ts
var STORAGE_KEY = "summit_star_ascent_records_v1";
var CAMERA_STORAGE_KEY = "summit_star_ascent_camera_v1";
var memStore = /* @__PURE__ */ new Map();
function safeLocalGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memStore.get(key) ?? null;
  }
}
function safeLocalSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memStore.set(key, value);
  }
}
async function loadBestRecords() {
  const defaults = { easy: null, normal: null, hard: null };
  try {
    if (window.pillowfort?.storage) {
      const saved = await Promise.race([
        window.pillowfort.storage.get(STORAGE_KEY, defaults),
        new Promise((resolve) => setTimeout(() => resolve(null), 600))
      ]);
      if (saved && typeof saved === "object") {
        return {
          easy: typeof saved.easy === "number" ? saved.easy : null,
          normal: typeof saved.normal === "number" ? saved.normal : null,
          hard: typeof saved.hard === "number" ? saved.hard : null
        };
      }
      return defaults;
    }
    const raw = safeLocalGet(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      easy: typeof parsed.easy === "number" ? parsed.easy : null,
      normal: typeof parsed.normal === "number" ? parsed.normal : null,
      hard: typeof parsed.hard === "number" ? parsed.hard : null
    };
  } catch {
    return defaults;
  }
}
async function saveBestRecords(records) {
  try {
    if (window.pillowfort?.storage) {
      await window.pillowfort.storage.set(STORAGE_KEY, records);
      return;
    }
    safeLocalSet(STORAGE_KEY, JSON.stringify(records));
  } catch {
  }
}
async function loadCameraMode() {
  try {
    if (window.pillowfort?.storage) {
      const saved = await Promise.race([
        window.pillowfort.storage.get(CAMERA_STORAGE_KEY, "default"),
        new Promise((resolve) => setTimeout(() => resolve(null), 600))
      ]);
      return saved === "topDown" || saved === "lowLeft" ? "topDown" : "default";
    }
    const raw = safeLocalGet(CAMERA_STORAGE_KEY);
    return raw === "topDown" || raw === "lowLeft" ? "topDown" : "default";
  } catch {
    return "default";
  }
}
async function saveCameraMode(mode) {
  try {
    if (window.pillowfort?.storage) {
      await window.pillowfort.storage.set(CAMERA_STORAGE_KEY, mode);
      return;
    }
    safeLocalSet(CAMERA_STORAGE_KEY, mode);
  } catch {
  }
}
function setTouchGamepadActive(active) {
  try {
    if (!window.pillowfort?.gamepad) return;
    if (active) {
      window.pillowfort.gamepad.setControls({
        dpad: "arrows",
        a: { label: "\u56DE\u907F", key: "Space" }
      });
    } else {
      window.pillowfort.gamepad.setControls(null);
    }
  } catch {
  }
}

// src/main.ts
var FIXED_DT = 1 / 60;
var MAX_SUBSTEPS = 4;
var SummitStarGame = class {
  canvas;
  renderer;
  scene;
  camera;
  timer = new THREE6.Timer();
  audio = new AudioManager();
  world;
  climber = new ClimberRig();
  hazards;
  gems;
  finale;
  // Game state
  screen = "title";
  difficulty = "normal";
  cameraMode = "default";
  cameraSnapNeeded = true;
  cameraRoll = 0;
  bestRecords = { easy: null, normal: null, hard: null };
  playerX = 0;
  playerY = 0;
  playerZ = CLIFF_CONSTANTS.PLAYER_Z;
  vx = 0;
  vy = 0;
  lives = CLIFF_CONSTANTS.MAX_LIVES;
  score = 0;
  runTime = 0;
  elapsed = 0;
  accumulator = 0;
  // Dodge & hit feedback
  dodgeTimer = 0;
  dodgeCooldown = 0;
  dodgeDir = 0;
  invulnTimer = 0;
  hitStaggerTimer = 0;
  shakeTimer = 0;
  fallVelY = 0;
  fallVelZ = 0;
  fallTimer = 0;
  peakAltitude = 0;
  summitElapsed = 0;
  // Input state
  keys = /* @__PURE__ */ new Set();
  prevGamepadDodge = false;
  hasGamepad = false;
  needsPauseRender = false;
  // Pre-allocated temporaries & bound callbacks (zero per-frame allocations)
  _tmpCamTarget = new THREE6.Vector3();
  _camLookCurrent = new THREE6.Vector3(0, 0.72, 1.25);
  _camLookTarget = new THREE6.Vector3(0, 0.72, 1.25);
  _tmpProj = new THREE6.Vector3();
  _inputState = { ix: 0, iy: 0, dodgePressed: false };
  _noop = () => {
  };
  _onWarn = () => this.audio.play("warning");
  _onHit = () => this.applyRockHit();
  _onMolePop = () => this.audio.play("mole_pop");
  _onGemCollected = (gx, gy, pts, colHex) => this.handleGemCollected(gx, gy, pts, colHex);
  // Cached HUD state to avoid unnecessary DOM mutations
  lastHudTimer = "";
  lastHudAlt = "";
  lastHudPct = -1;
  lastHudLives = -1;
  lastHudScore = -1;
  lastHudDodgeReady = null;
  scoreBumpTimer = null;
  damageFlashTimer = null;
  summitFlashTimer = null;
  // DOM elements
  elScreens;
  elHearts;
  elTimer;
  elAltitude;
  elScore;
  elScorePill;
  elScorePopups;
  elDiffLabel;
  elDodgePill;
  elAltFill;
  elAltMarker;
  elDamageFlash;
  elSummitFlash;
  elBtnMute;
  elBtnCamTitle;
  elBtnCamHud;
  elDropOverlay;
  elLoadingOverlay;
  elLoadingText;
  elAvatarInput;
  elAvatarStatus;
  elBtnAvatarReset;
  elAvatarToast;
  toastTimer = null;
  dragDepth = 0;
  isLoadingAvatar = false;
  ready = false;
  rafId = 0;
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.renderer = new THREE6.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      powerPreference: "high-performance",
      stencil: false
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
    this.renderer.outputColorSpace = THREE6.SRGBColorSpace;
    this.renderer.toneMapping = THREE6.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE6.BasicShadowMap;
    this.scene = new THREE6.Scene();
    this.camera = new THREE6.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 420);
    this.elScreens = {
      title: document.getElementById("screen-title"),
      hud: document.getElementById("screen-hud"),
      pause: document.getElementById("screen-pause"),
      clear: document.getElementById("screen-clear"),
      gameover: document.getElementById("screen-gameover")
    };
    this.elHearts = Array.from(document.querySelectorAll("#hearts-bar .heart"));
    this.elTimer = document.getElementById("hud-timer");
    this.elAltitude = document.getElementById("hud-altitude");
    this.elScore = document.getElementById("hud-score");
    this.elScorePill = document.getElementById("hud-score-pill");
    this.elScorePopups = document.getElementById("score-popups");
    this.elDiffLabel = document.getElementById("hud-diff-label");
    this.elDodgePill = document.getElementById("hud-dodge-pill");
    this.elAltFill = document.getElementById("alt-gauge-fill");
    this.elAltMarker = document.getElementById("alt-gauge-marker");
    this.elDamageFlash = document.getElementById("damage-flash");
    this.elSummitFlash = document.getElementById("summit-flash");
    this.elBtnMute = document.getElementById("btn-mute");
    this.elBtnCamTitle = document.getElementById("btn-cam-title");
    this.elBtnCamHud = document.getElementById("btn-cam-hud");
    this.elDropOverlay = document.getElementById("drop-overlay");
    this.elLoadingOverlay = document.getElementById("avatar-loading-overlay");
    this.elLoadingText = document.getElementById("avatar-loading-text");
    this.elAvatarInput = document.getElementById("avatar-file-input");
    this.elAvatarStatus = document.getElementById("avatar-status-label");
    this.elBtnAvatarReset = document.getElementById("btn-avatar-reset");
    this.elAvatarToast = document.getElementById("avatar-toast");
    this.bindEvents();
    this.updateCameraUi();
    this.handleResize();
    this.registerDebugHandle();
    void this.initAsync();
  }
  async initAsync() {
    const loader = new GLTFLoader2();
    const texLoader = new THREE6.TextureLoader();
    this.world = await buildWorld(this.scene, loader, texLoader);
    this.hazards = new HazardManager(this.scene, this.world.gradientMap);
    this.gems = new GemMoleManager(this.scene);
    this.finale = new SummitFinaleEffects(this.scene);
    await Promise.all([
      this.climber.load(loader, this.world.gradientMap),
      this.hazards.load(loader, texLoader, this.world.gradientMap),
      this.gems.load(loader, this.world.gradientMap)
    ]);
    this.scene.add(this.climber.group);
    this.climber.attachEffects(this.scene, this.world.findNearestHold);
    this.resetToTitlePose();
    this.updateAvatarUi();
    this.ready = true;
    loadBestRecords().then((records) => {
      this.bestRecords = records;
      this.refreshBestRecordLabels();
    });
    loadCameraMode().then((mode) => {
      if (mode !== this.cameraMode) {
        this.setCameraMode(mode, false);
      }
    });
    this.rafId = requestAnimationFrame(this.loop);
  }
  bindEvents() {
    window.addEventListener("resize", this.handleResize);
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const unlockOnce = () => {
      this.audio.unlock();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
    };
    window.addEventListener("pointerdown", unlockOnce);
    window.addEventListener("keydown", unlockOnce);
    window.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        if (this.screen === "playing") e.preventDefault();
      }
      if (e.code === "Escape" && (this.screen === "playing" || this.screen === "paused")) {
        e.preventDefault();
        if (this.screen === "playing") this.pauseGame();
        else this.resumeGame();
        return;
      }
      if (e.code === "KeyC" && !this.keys.has(e.code) && (this.screen === "title" || this.screen === "playing")) {
        e.preventDefault();
        this.audio.unlock();
        this.audio.play("ui_click");
        this.toggleCameraMode();
      }
      if ((e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") && !this.keys.has(e.code)) {
        if (this.screen === "playing") {
          this.trySideStep();
        }
      }
      this.keys.add(e.code);
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener("blur", () => {
      this.keys.clear();
    });
    window.addEventListener("gamepadconnected", () => {
      this.hasGamepad = true;
    });
    window.addEventListener("gamepaddisconnected", () => {
      try {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        this.hasGamepad = Array.from(pads).some((p) => p !== null);
      } catch {
        this.hasGamepad = false;
      }
    });
    document.querySelectorAll("#difficulty-grid .diff-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio.unlock();
        this.audio.play("ui_click");
        const diff = btn.getAttribute("data-diff");
        if (diff && DIFFICULTIES[diff]) {
          this.setDifficulty(diff);
        }
      });
    });
    document.getElementById("btn-start").addEventListener("click", () => {
      this.audio.unlock();
      this.audio.play("ui_click");
      this.startRun(this.difficulty);
    });
    document.getElementById("btn-pause").addEventListener("click", () => {
      this.audio.play("ui_click");
      this.pauseGame();
    });
    document.getElementById("btn-resume").addEventListener("click", () => {
      this.audio.play("ui_click");
      this.resumeGame();
    });
    document.getElementById("btn-pause-title").addEventListener("click", () => {
      this.audio.play("ui_click");
      this.returnToTitle();
    });
    document.getElementById("btn-clear-retry").addEventListener("click", () => {
      this.audio.play("ui_click");
      this.startRun(this.difficulty);
    });
    document.getElementById("btn-clear-title").addEventListener("click", () => {
      this.audio.play("ui_click");
      this.returnToTitle();
    });
    document.getElementById("btn-go-retry").addEventListener("click", () => {
      this.audio.play("ui_click");
      this.startRun(this.difficulty);
    });
    document.getElementById("btn-go-title").addEventListener("click", () => {
      this.audio.play("ui_click");
      this.returnToTitle();
    });
    const onCameraToggleClick = () => {
      this.audio.unlock();
      this.audio.play("ui_click");
      this.toggleCameraMode();
    };
    this.elBtnCamTitle.addEventListener("click", onCameraToggleClick);
    this.elBtnCamHud.addEventListener("click", onCameraToggleClick);
    this.elBtnMute.addEventListener("click", () => {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      this.elBtnMute.textContent = muted ? "\u{1F507} OFF" : "\u{1F50A} ON";
    });
    const openFilePicker = () => {
      this.audio.unlock();
      this.audio.play("ui_click");
      this.elAvatarInput.value = "";
      this.elAvatarInput.click();
    };
    document.getElementById("btn-avatar-upload").addEventListener("click", openFilePicker);
    document.getElementById("btn-pause-avatar").addEventListener("click", openFilePicker);
    this.elBtnAvatarReset.addEventListener("click", () => {
      this.audio.unlock();
      this.audio.play("ui_click");
      this.resetAvatar();
    });
    this.elAvatarInput.addEventListener("change", () => {
      const files = this.elAvatarInput.files;
      if (files && files.length > 0) {
        void this.handleAvatarFiles(Array.from(files));
      }
    });
    window.addEventListener(
      "dragenter",
      (e) => {
        e.preventDefault();
        this.dragDepth++;
        this.elDropOverlay.classList.add("active");
      },
      true
    );
    window.addEventListener(
      "dragover",
      (e) => {
        e.preventDefault();
        if (e.dataTransfer) {
          e.dataTransfer.dropEffect = "copy";
        }
        if (!this.elDropOverlay.classList.contains("active")) {
          this.elDropOverlay.classList.add("active");
        }
      },
      true
    );
    window.addEventListener(
      "dragleave",
      (e) => {
        e.preventDefault();
        this.dragDepth = Math.max(0, this.dragDepth - 1);
        if (this.dragDepth === 0 || e.relatedTarget === null) {
          this.dragDepth = 0;
          this.elDropOverlay.classList.remove("active");
        }
      },
      true
    );
    window.addEventListener(
      "dragend",
      () => {
        this.dragDepth = 0;
        this.elDropOverlay.classList.remove("active");
      },
      true
    );
    window.addEventListener(
      "drop",
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.dragDepth = 0;
        this.elDropOverlay.classList.remove("active");
        if (this.isLoadingAvatar) return;
        const dt = e.dataTransfer;
        if (!dt) {
          this.showToast("\u30C9\u30ED\u30C3\u30D7\u3055\u308C\u305F\u30D5\u30A1\u30A4\u30EB\u3092\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3067\u3057\u305F", true);
          return;
        }
        const droppedFiles = dt.files ? Array.from(dt.files) : [];
        if (droppedFiles.length === 0) {
          this.showToast("\u5BFE\u5FDC\u3059\u308B\u30E2\u30C7\u30EB\u30D5\u30A1\u30A4\u30EB\uFF08.vrm\uFF09\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F", true);
          return;
        }
        void this.handleAvatarFiles(droppedFiles);
      },
      true
    );
  }
  yieldToPaint() {
    return new Promise((resolve) => {
      requestAnimationFrame(() => {
        window.setTimeout(resolve, 0);
      });
    });
  }
  setAvatarLoading(active, message = "\u30E2\u30C7\u30EB\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D...") {
    this.isLoadingAvatar = active;
    this.elLoadingText.textContent = message;
    this.elLoadingOverlay.classList.toggle("active", active);
    this.elLoadingOverlay.setAttribute("aria-hidden", active ? "false" : "true");
  }
  showToast(message, isError = false) {
    this.elAvatarToast.textContent = message;
    this.elAvatarToast.classList.toggle("error", isError);
    this.elAvatarToast.classList.add("visible");
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.elAvatarToast.classList.remove("visible");
      this.toastTimer = null;
    }, 3400);
  }
  updateAvatarUi() {
    this.elAvatarStatus.textContent = `\u30A2\u30D0\u30BF\u30FC\uFF1A${this.climber.avatarName}`;
    this.elBtnAvatarReset.style.display = this.climber.isCustomAvatar ? "inline-flex" : "none";
  }
  async handleAvatarFiles(files) {
    if (this.isLoadingAvatar) return;
    const modelFile = files.find((f) => f.name.toLowerCase().endsWith(".vrm"));
    if (!modelFile) {
      this.setAvatarLoading(false);
      this.elAvatarInput.value = "";
      this.showToast(".vrm \u30D5\u30A1\u30A4\u30EB\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044", true);
      return;
    }
    try {
      this.setAvatarLoading(true, "\u30E2\u30C7\u30EB\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D...");
      this.showToast("\u30E2\u30C7\u30EB\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D...");
      await this.yieldToPaint();
      if (this.climber.isCustomAvatar) {
        this.climber.resetToDefault();
        this.renderer.renderLists.dispose();
        await this.yieldToPaint();
      }
      const buffer = await modelFile.arrayBuffer();
      const loadedName = await this.loadAvatarFromBuffer(buffer, modelFile.name);
      this.showToast(`\u30A2\u30D0\u30BF\u30FC\u5909\u66F4\u5B8C\u4E86\uFF1A${loadedName}`);
    } catch (err) {
      console.error("Failed to load avatar:", err);
      this.updateAvatarUi();
      this.showToast("\u30E2\u30C7\u30EB\u306E\u8AAD\u307F\u8FBC\u307F\u306B\u5931\u6557\u3057\u307E\u3057\u305F\uFF08.vrm \u5F62\u5F0F\u304B\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\uFF09", true);
    } finally {
      this.setAvatarLoading(false);
      this.elAvatarInput.value = "";
      this.accumulator = 0;
    }
  }
  async loadAvatarFromBuffer(buffer, fileName) {
    const result = await this.climber.loadVrmFromBuffer(buffer, fileName);
    this.renderer.renderLists.dispose();
    this.updateAvatarUi();
    this.needsPauseRender = true;
    this.syncDebugState();
    return result.name;
  }
  resetAvatar(silent = false) {
    this.climber.resetToDefault();
    this.renderer.renderLists.dispose();
    this.updateAvatarUi();
    this.needsPauseRender = true;
    if (!silent) {
      this.showToast("\u30C7\u30D5\u30A9\u30EB\u30C8\u30A2\u30D0\u30BF\u30FC\u306B\u623B\u3057\u307E\u3057\u305F");
    }
    this.syncDebugState();
  }
  handleResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.fov = this.camera.aspect < 0.85 ? 64 : 54;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.needsPauseRender = true;
  };
  setDifficulty(diff) {
    this.difficulty = diff;
    document.querySelectorAll("#difficulty-grid .diff-card").forEach((btn) => {
      btn.classList.toggle("selected", btn.getAttribute("data-diff") === diff);
    });
  }
  setCameraMode(mode, notify = true) {
    this.cameraMode = mode;
    this.updateCameraUi();
    void saveCameraMode(mode);
    if (notify) {
      this.showToast(
        mode === "topDown" ? "\u8996\u70B9\u5207\u66FF\uFF1A\u898B\u4E0B\u308D\u3057\u8996\u70B9" : "\u8996\u70B9\u5207\u66FF\uFF1A\u6A19\u6E96\u8996\u70B9"
      );
    }
    this.needsPauseRender = true;
    this.syncDebugState();
  }
  toggleCameraMode() {
    const next = this.cameraMode === "default" ? "topDown" : "default";
    this.setCameraMode(next, true);
    return next;
  }
  updateCameraUi() {
    const isTopDown = this.cameraMode === "topDown";
    if (this.elBtnCamTitle) {
      this.elBtnCamTitle.textContent = isTopDown ? "\u{1F4F7} \u8996\u70B9\uFF1A\u898B\u4E0B\u308D\u3057\u8996\u70B9" : "\u{1F4F7} \u8996\u70B9\uFF1A\u6A19\u6E96\u8996\u70B9";
      this.elBtnCamTitle.classList.toggle("active-cam", isTopDown);
      this.elBtnCamTitle.setAttribute("aria-pressed", String(isTopDown));
    }
    if (this.elBtnCamHud) {
      this.elBtnCamHud.textContent = isTopDown ? "\u{1F4F7} \u898B\u4E0B\u308D\u3057" : "\u{1F4F7} \u6A19\u6E96";
      this.elBtnCamHud.classList.toggle("active-cam", isTopDown);
      this.elBtnCamHud.setAttribute("aria-pressed", String(isTopDown));
    }
  }
  refreshBestRecordLabels() {
    for (const id of ["easy", "normal", "hard"]) {
      const el = document.getElementById(`best-${id}`);
      if (!el) continue;
      const val = this.bestRecords[id];
      el.textContent = val !== null ? `BEST ${formatTime(val)}` : "BEST --:--.--";
    }
  }
  setActiveScreen(name) {
    this.screen = name;
    this.elScreens.title.classList.toggle("active", name === "title");
    this.elScreens.hud.classList.toggle("active", name === "playing" || name === "paused" || name === "falling");
    this.elScreens.pause.classList.toggle("active", name === "paused");
    this.elScreens.clear.classList.toggle("active", name === "clear");
    this.elScreens.gameover.classList.toggle("active", name === "gameover");
    setTouchGamepadActive(name === "playing");
  }
  clearRunTimers() {
    if (this.scoreBumpTimer !== null) {
      window.clearTimeout(this.scoreBumpTimer);
      this.scoreBumpTimer = null;
    }
    if (this.damageFlashTimer !== null) {
      window.clearTimeout(this.damageFlashTimer);
      this.damageFlashTimer = null;
    }
    if (this.summitFlashTimer !== null) {
      window.clearTimeout(this.summitFlashTimer);
      this.summitFlashTimer = null;
    }
    this.elScorePill.classList.remove("bump");
    this.elDamageFlash.style.opacity = "0";
    this.elSummitFlash.style.opacity = "0";
    this.elScorePopups.replaceChildren();
    this.accumulator = 0;
  }
  resetToTitlePose() {
    this.clearRunTimers();
    this.cameraSnapNeeded = true;
    this.playerX = 0;
    this.playerY = 0.2;
    this.playerZ = 1.25;
    this.vx = 0;
    this.vy = 0;
    this.lives = CLIFF_CONSTANTS.MAX_LIVES;
    this.score = 0;
    this.runTime = 0;
    this.invulnTimer = 0;
    this.hitStaggerTimer = 0;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.climber.setHitFlash(0);
    this.climber.setBlinkVisible(true);
    this.climber.clearEffects();
    this.climber.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.climber.resetPoseRotation(Math.PI, "title");
    if (this.world) {
      this.world.finishTape.visible = true;
      this.world.updateSunFocus(0);
    }
    if (this.hazards) {
      this.hazards.clear();
    }
    if (this.gems) {
      this.gems.reset();
    }
    if (this.finale) {
      this.finale.stop();
    }
  }
  returnToTitle() {
    this.audio.stopSummitFinale();
    this.audio.setBgmDuck(false);
    this.audio.stopBgm();
    this.keys.clear();
    this.elAvatarInput.value = "";
    if (this.climber.isCustomAvatar) {
      this.climber.resetToDefault();
      this.updateAvatarUi();
    }
    this.renderer.renderLists.dispose();
    this.resetToTitlePose();
    this.setActiveScreen("title");
    this.syncDebugState();
  }
  startRun(diff) {
    if (diff && DIFFICULTIES[diff]) {
      this.setDifficulty(diff);
    }
    this.audio.stopSummitFinale();
    this.clearRunTimers();
    this.cameraSnapNeeded = true;
    this.playerX = 0;
    this.playerY = 0.6;
    this.playerZ = CLIFF_CONSTANTS.PLAYER_Z;
    this.vx = 0;
    this.vy = 0;
    this.lives = CLIFF_CONSTANTS.MAX_LIVES;
    this.score = 0;
    this.runTime = 0;
    this.peakAltitude = 0;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.dodgeDir = 0;
    this.invulnTimer = 0;
    this.hitStaggerTimer = 0;
    this.shakeTimer = 0;
    this.fallTimer = 0;
    this.climber.setHitFlash(0);
    this.climber.setBlinkVisible(true);
    this.climber.clearEffects();
    this.climber.resetPoseRotation(0, "climbing");
    this.climber.group.position.set(this.playerX, this.playerY, this.playerZ);
    if (this.world) {
      this.world.finishTape.visible = true;
      this.world.updateSunFocus(this.playerY);
    }
    if (this.hazards) {
      this.hazards.clear();
    }
    if (this.gems) {
      this.gems.reset();
    }
    if (this.finale) {
      this.finale.stop();
    }
    this.renderer.renderLists.dispose();
    this.elDiffLabel.textContent = DIFFICULTIES[this.difficulty].labelJp;
    this.lastHudLives = -1;
    this.lastHudScore = -1;
    this.lastHudDodgeReady = null;
    this.updateHud();
    this.setActiveScreen("playing");
    this.audio.setBgmDuck(false);
    this.audio.startBgm();
    this.syncDebugState();
  }
  handleGemCollected(x, y, points, colorHex) {
    this.score += points;
    this.audio.play("gem_pickup");
    this.elScorePill.classList.add("bump");
    if (this.scoreBumpTimer !== null) {
      window.clearTimeout(this.scoreBumpTimer);
    }
    this.scoreBumpTimer = window.setTimeout(() => {
      this.elScorePill.classList.remove("bump");
      this.scoreBumpTimer = null;
    }, 150);
    this._tmpProj.set(x, y + 0.35, CLIFF_CONSTANTS.PLAYER_Z + 0.2);
    this._tmpProj.project(this.camera);
    const sx = (this._tmpProj.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-this._tmpProj.y * 0.5 + 0.5) * window.innerHeight;
    if (sx >= 0 && sx <= window.innerWidth && sy >= 0 && sy <= window.innerHeight) {
      const el = document.createElement("div");
      el.className = "floating-score";
      el.textContent = `+${points}`;
      el.style.left = `${sx.toFixed(1)}px`;
      el.style.top = `${sy.toFixed(1)}px`;
      if (points >= 200) {
        el.style.color = "#ffd426";
        el.style.fontSize = "28px";
      } else {
        el.style.color = `#${colorHex.toString(16).padStart(6, "0")}`;
      }
      this.elScorePopups.appendChild(el);
      window.setTimeout(() => {
        el.remove();
      }, 860);
    }
    this.updateHud();
    this.syncDebugState();
  }
  pauseGame() {
    if (this.screen !== "playing") return;
    this.audio.setBgmDuck(true);
    this.needsPauseRender = true;
    this.setActiveScreen("paused");
    this.syncDebugState();
  }
  resumeGame() {
    if (this.screen !== "paused") return;
    this.audio.setBgmDuck(false);
    this.setActiveScreen("playing");
    this.syncDebugState();
  }
  getMovementInput() {
    let ix = 0;
    let iy = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) ix -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) ix += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) iy += 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) iy -= 1;
    let dodgePressed = false;
    if (this.hasGamepad) {
      try {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        for (let i = 0; i < pads.length; i++) {
          const pad = pads[i];
          if (!pad) continue;
          if (Math.abs(pad.axes[0]) > 0.25) ix = pad.axes[0];
          if (Math.abs(pad.axes[1]) > 0.25) iy = -pad.axes[1];
          if (pad.buttons[14]?.pressed) ix = -1;
          if (pad.buttons[15]?.pressed) ix = 1;
          if (pad.buttons[12]?.pressed) iy = 1;
          if (pad.buttons[13]?.pressed) iy = -1;
          const btnDodge = Boolean(pad.buttons[0]?.pressed || pad.buttons[1]?.pressed);
          if (btnDodge && !this.prevGamepadDodge) {
            dodgePressed = true;
          }
          this.prevGamepadDodge = btnDodge;
          break;
        }
      } catch {
      }
    }
    if (this.cameraMode === "topDown") {
      ix = -ix;
    }
    this._inputState.ix = THREE6.MathUtils.clamp(ix, -1, 1);
    this._inputState.iy = THREE6.MathUtils.clamp(iy, -1, 1);
    this._inputState.dodgePressed = dodgePressed;
    return this._inputState;
  }
  trySideStep() {
    if (this.dodgeCooldown > 0 || this.hitStaggerTimer > 0) return;
    const { ix } = this.getMovementInput();
    let dir = 0;
    if (ix < -0.15) dir = -1;
    else if (ix > 0.15) dir = 1;
    else dir = this.hazards ? this.hazards.getNearestDangerDirection(this.playerX) : 1;
    if (dir < 0 && this.playerX <= -CLIFF_CONSTANTS.HALF_PLAY_WIDTH + 0.35) dir = 1;
    if (dir > 0 && this.playerX >= CLIFF_CONSTANTS.HALF_PLAY_WIDTH - 0.35) dir = -1;
    this.dodgeDir = dir;
    this.dodgeTimer = 0.2;
    this.dodgeCooldown = 0.58;
    this.audio.play("sidestep");
  }
  applyRockHit() {
    if (this.screen !== "playing" || this.invulnTimer > 0) return;
    this.lives = Math.max(0, this.lives - 1);
    this.audio.play("rock_hit");
    this.shakeTimer = 0.32;
    this.elDamageFlash.style.opacity = "1";
    if (this.damageFlashTimer !== null) {
      window.clearTimeout(this.damageFlashTimer);
    }
    this.damageFlashTimer = window.setTimeout(() => {
      this.elDamageFlash.style.opacity = "0";
      this.damageFlashTimer = null;
    }, 160);
    if (this.lives <= 0) {
      this.triggerFallGameOver();
    } else {
      this.invulnTimer = 1.35;
      this.hitStaggerTimer = 0.32;
      this.playerY = Math.max(0.4, this.playerY - 1.35);
      this.updateHud();
    }
    this.syncDebugState();
  }
  triggerFallGameOver() {
    this.setActiveScreen("falling");
    this.audio.setBgmDuck(true);
    this.audio.play("fall_gameover");
    this.fallVelY = 2.6;
    this.fallVelZ = 3.8;
    this.fallTimer = 0;
    this.updateHud();
  }
  triggerSummitClear() {
    if (this.screen !== "playing") return;
    this.playerY = CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.42;
    this.playerZ = -1.35;
    this.playerX = THREE6.MathUtils.clamp(this.playerX, -2.2, 2.2);
    this.climber.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.climber.resetSummitAnim();
    this.climber.setHitFlash(0);
    this.climber.setBlinkVisible(true);
    if (this.world) {
      this.world.finishTape.visible = false;
      this.world.updateSunFocus(this.playerY);
    }
    if (this.hazards) {
      this.hazards.clear();
    }
    if (this.finale) {
      this.finale.start(this.playerX, this.playerY, this.playerZ);
    }
    this.elSummitFlash.style.opacity = "0.78";
    if (this.summitFlashTimer !== null) {
      window.clearTimeout(this.summitFlashTimer);
    }
    this.summitFlashTimer = window.setTimeout(() => {
      this.elSummitFlash.style.opacity = "0";
      this.summitFlashTimer = null;
    }, 110);
    this.audio.setBgmDuck(true);
    this.audio.playSummitFinale();
    const prevBest = this.bestRecords[this.difficulty];
    const isNewRecord = prevBest === null || this.runTime < prevBest;
    if (isNewRecord) {
      this.bestRecords[this.difficulty] = this.runTime;
      this.refreshBestRecordLabels();
      void saveBestRecords(this.bestRecords);
    }
    document.getElementById("clear-time").textContent = formatTime(this.runTime);
    document.getElementById("clear-new-record").style.display = isNewRecord ? "inline-block" : "none";
    document.getElementById("clear-score").textContent = String(this.score);
    document.getElementById("clear-diff").textContent = DIFFICULTIES[this.difficulty].labelJp;
    document.getElementById("clear-lives").textContent = "\u2665".repeat(this.lives) + "\u2661".repeat(CLIFF_CONSTANTS.MAX_LIVES - this.lives);
    this.summitElapsed = 0;
    this.cameraRoll = 0;
    this.camera.up.set(0, 1, 0);
    const initAngle = 0.52;
    const initRadius = this.camera.aspect < 0.85 ? 5.6 : 4.95;
    this.camera.position.set(
      this.playerX + Math.sin(initAngle) * initRadius,
      CLIFF_CONSTANTS.SUMMIT_HEIGHT + 2.1,
      this.playerZ + Math.cos(initAngle) * initRadius
    );
    this._camLookCurrent.set(this.playerX, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 1, this.playerZ - 0.1);
    this.camera.lookAt(this._camLookCurrent);
    this.setActiveScreen("clear");
    this.syncDebugState();
  }
  updateHud() {
    if (this.lives !== this.lastHudLives) {
      this.lastHudLives = this.lives;
      for (let i = 0; i < this.elHearts.length; i++) {
        this.elHearts[i].classList.toggle("lost", i >= this.lives);
      }
    }
    const timerStr = formatTime(this.runTime);
    if (timerStr !== this.lastHudTimer) {
      this.lastHudTimer = timerStr;
      this.elTimer.textContent = timerStr;
    }
    const altDisplay = Math.min(CLIFF_CONSTANTS.SUMMIT_HEIGHT, Math.max(0, this.playerY));
    const altStr = `${altDisplay.toFixed(1)}m / ${CLIFF_CONSTANTS.SUMMIT_HEIGHT}m`;
    if (altStr !== this.lastHudAlt) {
      this.lastHudAlt = altStr;
      this.elAltitude.textContent = altStr;
    }
    if (this.score !== this.lastHudScore) {
      this.lastHudScore = this.score;
      this.elScore.textContent = String(this.score);
    }
    const pct = Math.round(THREE6.MathUtils.clamp(altDisplay / CLIFF_CONSTANTS.SUMMIT_HEIGHT, 0, 1) * 1e3) / 10;
    if (pct !== this.lastHudPct) {
      this.lastHudPct = pct;
      const ratio = pct * 0.01;
      this.elAltFill.style.transform = `scaleY(${ratio.toFixed(4)})`;
      this.elAltMarker.style.bottom = `${Math.min(96, Math.max(4, pct))}%`;
    }
    const ready = this.dodgeCooldown <= 0;
    if (ready !== this.lastHudDodgeReady) {
      this.lastHudDodgeReady = ready;
      this.elDodgePill.classList.toggle("cooling", !ready);
      this.elDodgePill.textContent = ready ? "\u56DE\u907F OK [Space]" : "\u56DE\u907F\u30C1\u30E3\u30FC\u30B8\u4E2D...";
    }
  }
  stepSimulation(dt) {
    if (!this.ready) return;
    this.elapsed += dt;
    if (this.screen === "title") {
      this.climber.updateAnim("title", dt, this.elapsed, 0, 0, 0);
      this.gems.update(dt, this.elapsed, false, this.playerX, this.playerY, this._noop, this._noop, this._noop);
      const sway = Math.sin(this.elapsed * 0.45) * 0.85;
      const bob = Math.sin(this.elapsed * 0.6) * 0.12;
      if (this.cameraMode === "topDown") {
        const zDist = this.camera.aspect < 0.85 ? 3.9 : 3.15;
        this._tmpCamTarget.set(0.95 + sway * 0.25, 3.35 + bob * 0.4, zDist);
        this._camLookTarget.set(0, 1.15, 1.22);
      } else {
        const zDist = this.camera.aspect < 0.85 ? 5.1 : 4.45;
        this._tmpCamTarget.set(sway * 0.65, 1.48 + bob * 0.7, zDist);
        this._camLookTarget.set(0, 1.15, 1.25);
      }
      if (this.cameraSnapNeeded) {
        this.camera.position.copy(this._tmpCamTarget);
        this._camLookCurrent.copy(this._camLookTarget);
        this.cameraRoll = 0;
        this.cameraSnapNeeded = false;
      } else {
        const alpha = Math.min(1, dt * 7.5);
        this.camera.position.lerp(this._tmpCamTarget, alpha);
        this._camLookCurrent.lerp(this._camLookTarget, alpha);
        this.cameraRoll = THREE6.MathUtils.lerp(this.cameraRoll, 0, alpha);
      }
      this.camera.up.set(Math.sin(this.cameraRoll), Math.cos(this.cameraRoll), 0);
      this.camera.lookAt(this._camLookCurrent);
      return;
    }
    if (this.screen === "paused") {
      return;
    }
    if (this.screen === "clear") {
      this.summitElapsed += dt;
      this.climber.updateAnim("summit", dt, this.elapsed, 0, 0, 0);
      this.hazards.update(dt, this.elapsed, false, this.playerX, this.playerY, DIFFICULTIES[this.difficulty], this._noop, this._noop);
      this.gems.update(dt, this.elapsed, false, this.playerX, this.playerY, this._noop, this._noop, this._noop);
      if (this.finale) {
        const cannonFired = this.finale.update(dt, this.elapsed);
        if (cannonFired) {
          this.audio.play("confetti_pop");
          this.audio.playSynthSparkleArpeggio();
        }
      }
      const isPortrait2 = this.camera.aspect < 0.85;
      const baseRadius = isPortrait2 ? 6.55 : 5.75;
      const introT = Math.min(1, this.summitElapsed / 1.8);
      const easeOut = 1 - Math.pow(1 - introT, 3);
      const orbitAngle = introT < 1 ? THREE6.MathUtils.lerp(0.52, -0.3, easeOut) : -0.3 * Math.cos((this.summitElapsed - 1.8) * 0.52) + Math.sin((this.summitElapsed - 1.8) * 0.46) * 0.72;
      const zoomBreath = introT < 1 ? 0 : Math.sin((this.summitElapsed - 1.8) * 0.72) * 0.32;
      const radius = THREE6.MathUtils.lerp(isPortrait2 ? 5.6 : 4.95, baseRadius, easeOut) + zoomBreath;
      const craneY = THREE6.MathUtils.lerp(CLIFF_CONSTANTS.SUMMIT_HEIGHT + 2.1, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 2.85, easeOut) + Math.sin(this.summitElapsed * 0.95) * 0.22;
      const camX = this.playerX + Math.sin(orbitAngle) * radius;
      const camZ = this.playerZ + Math.cos(orbitAngle) * radius;
      this._tmpCamTarget.set(camX, craneY, camZ);
      this._camLookTarget.set(
        this.playerX,
        CLIFF_CONSTANTS.SUMMIT_HEIGHT + 1.02 + Math.sin(this.summitElapsed * 1.1) * 0.06,
        this.playerZ - 0.12
      );
      const followAlpha = Math.min(1, dt * 4.5);
      this.camera.position.lerp(this._tmpCamTarget, followAlpha);
      this._camLookCurrent.lerp(this._camLookTarget, followAlpha);
      this.cameraRoll = THREE6.MathUtils.lerp(this.cameraRoll, 0, Math.min(1, dt * 6));
      this.camera.up.set(Math.sin(this.cameraRoll), Math.cos(this.cameraRoll), 0);
      this.camera.lookAt(this._camLookCurrent);
      return;
    }
    if (this.screen === "falling" || this.screen === "gameover") {
      this.fallTimer += dt;
      if (this.screen === "falling") {
        this.fallVelY -= 19.5 * dt;
        this.playerY += this.fallVelY * dt;
        this.playerZ += this.fallVelZ * dt;
        this.climber.group.position.set(this.playerX, this.playerY, this.playerZ);
        this.climber.updateAnim("falling", dt, this.elapsed, 0, 0, 0);
        const safeCamY = Math.max(4.5, this.playerY + 4.2);
        this._tmpCamTarget.set(this.playerX * 0.45, safeCamY, Math.min(16, this.playerZ + 8.5));
        this.camera.position.lerp(this._tmpCamTarget, Math.min(1, dt * 4));
        this.cameraRoll = THREE6.MathUtils.lerp(this.cameraRoll, 0, Math.min(1, dt * 5));
        this.camera.up.set(Math.sin(this.cameraRoll), Math.cos(this.cameraRoll), 0);
        this.camera.lookAt(this.playerX * 0.4, Math.max(2, this.playerY + 1.2), 0);
        if (this.fallTimer >= 1.15) {
          document.getElementById("go-score").textContent = String(this.score);
          document.getElementById("go-altitude").textContent = `${this.peakAltitude.toFixed(1)}m / ${CLIFF_CONSTANTS.SUMMIT_HEIGHT}m`;
          document.getElementById("go-time").textContent = formatTime(this.runTime);
          this.setActiveScreen("gameover");
          this.syncDebugState();
        }
      }
      this.hazards.update(dt, this.elapsed, false, this.playerX, this.playerY, DIFFICULTIES[this.difficulty], this._noop, this._noop);
      this.gems.update(dt, this.elapsed, false, this.playerX, this.playerY, this._noop, this._noop, this._noop);
      return;
    }
    this.runTime += dt;
    const input = this.getMovementInput();
    const ix = input.ix;
    const iy = input.iy;
    if (input.dodgePressed) {
      this.trySideStep();
    }
    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitStaggerTimer > 0) this.hitStaggerTimer = Math.max(0, this.hitStaggerTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    const climbSpeedUp = 4.65;
    const climbSpeedDown = 3.2;
    const lateralSpeed = 5.4;
    const dodgeSpeed = 13.8;
    let targetVx = 0;
    let targetVy = 0;
    if (this.hitStaggerTimer > 0) {
      targetVx = 0;
      targetVy = 0;
    } else if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      targetVx = this.dodgeDir * dodgeSpeed;
      targetVy = iy > 0 ? climbSpeedUp * 0.45 : 0;
    } else {
      targetVx = ix * lateralSpeed;
      targetVy = iy >= 0 ? iy * climbSpeedUp : iy * climbSpeedDown;
    }
    const accel = this.dodgeTimer > 0 ? 28 : 16;
    this.vx = THREE6.MathUtils.lerp(this.vx, targetVx, Math.min(1, dt * accel));
    this.vy = THREE6.MathUtils.lerp(this.vy, targetVy, Math.min(1, dt * accel));
    this.playerX = THREE6.MathUtils.clamp(
      this.playerX + this.vx * dt,
      -CLIFF_CONSTANTS.HALF_PLAY_WIDTH,
      CLIFF_CONSTANTS.HALF_PLAY_WIDTH
    );
    this.playerY = Math.max(0.4, this.playerY + this.vy * dt);
    if (this.playerY > this.peakAltitude) {
      this.peakAltitude = Math.min(CLIFF_CONSTANTS.SUMMIT_HEIGHT, this.playerY);
    }
    this.climber.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.world.updateSunFocus(this.playerY);
    if (this.hitStaggerTimer > 0) {
      this.climber.setHitFlash(0.85);
      this.climber.setBlinkVisible(true);
    } else if (this.invulnTimer > 0) {
      this.climber.setHitFlash(0);
      this.climber.setBlinkVisible(Math.floor(this.elapsed * 18) % 2 === 0);
    } else {
      this.climber.setHitFlash(0);
      this.climber.setBlinkVisible(true);
    }
    const animMode = this.hitStaggerTimer > 0 ? "hit" : "climbing";
    const moveMag = Math.hypot(this.vx, this.vy);
    const stepped = this.climber.updateAnim(
      animMode,
      dt,
      this.elapsed,
      moveMag,
      this.vx,
      this.dodgeTimer > 0 ? this.dodgeDir : 0,
      this.cameraMode === "topDown",
      this.cameraSnapNeeded
    );
    if (stepped) {
      this.audio.play("climb_step");
    }
    const diffCfg = DIFFICULTIES[this.difficulty];
    this.hazards.update(
      dt,
      this.elapsed,
      true,
      this.playerX,
      this.playerY,
      diffCfg,
      this._onWarn,
      this._onHit
    );
    this.gems.update(
      dt,
      this.elapsed,
      this.screen === "playing",
      this.playerX,
      this.playerY,
      this._onGemCollected,
      this._onMolePop,
      this._onHit
    );
    if (this.playerY >= CLIFF_CONSTANTS.SUMMIT_HEIGHT) {
      this.triggerSummitClear();
      return;
    }
    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;
    const isPortrait = this.camera.aspect < 0.85;
    if (this.cameraMode === "topDown") {
      const desiredCamX = this.playerX * 0.86 + 0.78 + shakeX;
      const desiredCamY = this.playerY + (isPortrait ? 4.05 : 3.55) + shakeY;
      const desiredCamZ = isPortrait ? 3.2 : 2.65;
      this._tmpCamTarget.set(desiredCamX, desiredCamY, desiredCamZ);
      this._camLookTarget.set(this.playerX * 0.84 + 0.08, this.playerY + 0.6, 0.4);
    } else {
      const desiredCamX = this.playerX * 0.72 + shakeX;
      const desiredCamY = this.playerY + 1.05 + shakeY;
      const desiredCamZ = isPortrait ? 7.5 : 6.1;
      this._tmpCamTarget.set(desiredCamX, desiredCamY, desiredCamZ);
      this._camLookTarget.set(this.playerX * 0.65, this.playerY + 2.35, 0.25);
    }
    const targetRoll = this.cameraMode === "topDown" ? Math.PI : 0;
    if (this.cameraSnapNeeded) {
      this.camera.position.copy(this._tmpCamTarget);
      this._camLookCurrent.copy(this._camLookTarget);
      this.cameraRoll = targetRoll;
      this.cameraSnapNeeded = false;
    } else {
      const alpha = Math.min(1, dt * 7);
      this.camera.position.lerp(this._tmpCamTarget, alpha);
      this._camLookCurrent.lerp(this._camLookTarget, alpha);
      this.cameraRoll = THREE6.MathUtils.lerp(this.cameraRoll, targetRoll, alpha);
    }
    this.camera.up.set(Math.sin(this.cameraRoll), Math.cos(this.cameraRoll), 0);
    this.camera.lookAt(this._camLookCurrent);
  }
  loop = (time) => {
    this.rafId = requestAnimationFrame(this.loop);
    this.timer.update(time);
    const rawDt = Math.min(this.timer.getDelta(), 0.05);
    if (this.screen === "paused") {
      if (this.needsPauseRender) {
        this.needsPauseRender = false;
        this.renderer.render(this.scene, this.camera);
      }
      return;
    }
    this.accumulator += rawDt;
    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < MAX_SUBSTEPS) {
      this.stepSimulation(FIXED_DT);
      this.accumulator -= FIXED_DT;
      steps++;
    }
    if (steps === MAX_SUBSTEPS) {
      this.accumulator = 0;
    }
    if (this.ready) {
      this.world.update(rawDt, this.elapsed);
      if (this.screen === "playing") {
        this.updateHud();
        this.syncDebugState();
      }
    }
    this.renderer.render(this.scene, this.camera);
  };
  syncDebugState() {
    if (!window.game) return;
    const st = window.game.state;
    st.screen = this.screen === "title" ? "title" : this.screen === "gameover" || this.screen === "clear" ? "gameover" : "playing";
    st.internalScreen = this.screen;
    st.difficulty = this.difficulty;
    st.cameraMode = this.cameraMode;
    st.score = this.score;
    st.lives = this.lives;
    st.time = Math.round(this.runTime * 100) / 100;
    st.altitude = Math.round(this.playerY * 100) / 100;
    st.summitHeight = CLIFF_CONSTANTS.SUMMIT_HEIGHT;
    st.activeRocks = this.hazards ? this.hazards.hazards.length : 0;
    st.gemsCollected = this.gems ? this.gems.gemsCollected : 0;
    st.totalGems = this.gems ? this.gems.totalGems : 0;
    st.activeMoles = this.gems ? this.gems.activePoppedMoles : 0;
    st.avatarName = this.climber.avatarName;
    st.isCustomAvatar = this.climber.isCustomAvatar;
    const p = st.player;
    p.x = Math.round(this.playerX * 100) / 100;
    p.y = Math.round(this.playerY * 100) / 100;
    p.z = Math.round(this.playerZ * 100) / 100;
    p.dodging = this.dodgeTimer > 0;
    p.invulnerable = this.invulnTimer > 0;
  }
  registerDebugHandle() {
    window.game = {
      state: {
        screen: "title",
        internalScreen: "title",
        difficulty: this.difficulty,
        cameraMode: this.cameraMode,
        score: 0,
        lives: CLIFF_CONSTANTS.MAX_LIVES,
        time: 0,
        altitude: 0,
        summitHeight: CLIFF_CONSTANTS.SUMMIT_HEIGHT,
        activeRocks: 0,
        gemsCollected: 0,
        totalGems: 0,
        activeMoles: 0,
        avatarName: this.climber.avatarName,
        isCustomAvatar: false,
        player: { x: 0, y: 0, z: 0, dodging: false, invulnerable: false }
      },
      sim: (seconds) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(stepDt);
        }
        this.renderer.render(this.scene, this.camera);
        this.syncDebugState();
      },
      pause: () => this.pauseGame(),
      resume: () => this.resumeGame(),
      start: (diff) => this.startRun(diff),
      returnToTitle: () => this.returnToTitle(),
      setDifficulty: (diff) => this.setDifficulty(diff),
      setCameraMode: (mode) => {
        this.setCameraMode(mode, false);
        this.cameraSnapNeeded = true;
        this.stepSimulation(FIXED_DT);
        this.renderer.render(this.scene, this.camera);
      },
      toggleCameraMode: () => {
        const next = this.toggleCameraMode();
        this.renderer.render(this.scene, this.camera);
        return next;
      },
      reachSummit: () => {
        if (this.screen === "playing") {
          this.playerY = CLIFF_CONSTANTS.SUMMIT_HEIGHT;
          this.triggerSummitClear();
          this.renderer.render(this.scene, this.camera);
        }
      },
      triggerHit: () => {
        this.invulnTimer = 0;
        this.applyRockHit();
        this.renderer.render(this.scene, this.camera);
      },
      resetAvatar: () => this.resetAvatar(),
      loadAvatarFromBuffer: (buffer, fileName) => this.loadAvatarFromBuffer(buffer, fileName)
    };
  }
};
new SummitStarGame();
/*! Bundled license information:

howler/dist/howler.js:
  (*!
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
  (*!
   *  Spatial Plugin - Adds support for stereo and 3D audio where Web Audio is supported.
   *  
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
*/
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ob3dsZXIvZGlzdC9ob3dsZXIuanMiLCAiLi4vc3JjL21haW4udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9jbGltYmVyLnRzIiwgIi4uL3NyYy90eXBlcy50cyIsICIuLi9zcmMvd29ybGQudHMiLCAiLi4vc3JjL2ZpbmFsZS50cyIsICIuLi9zcmMvZ2Vtcy50cyIsICIuLi9zcmMvaGF6YXJkcy50cyIsICIuLi9zcmMvcGxhdGZvcm0udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qIVxuICogIGhvd2xlci5qcyB2Mi4yLjRcbiAqICBob3dsZXJqcy5jb21cbiAqXG4gKiAgKGMpIDIwMTMtMjAyMCwgSmFtZXMgU2ltcHNvbiBvZiBHb2xkRmlyZSBTdHVkaW9zXG4gKiAgZ29sZGZpcmVzdHVkaW9zLmNvbVxuICpcbiAqICBNSVQgTGljZW5zZVxuICovXG5cbihmdW5jdGlvbigpIHtcblxuICAndXNlIHN0cmljdCc7XG5cbiAgLyoqIEdsb2JhbCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBDcmVhdGUgdGhlIGdsb2JhbCBjb250cm9sbGVyLiBBbGwgY29udGFpbmVkIG1ldGhvZHMgYW5kIHByb3BlcnRpZXMgYXBwbHlcbiAgICogdG8gYWxsIHNvdW5kcyB0aGF0IGFyZSBjdXJyZW50bHkgcGxheWluZyBvciB3aWxsIGJlIGluIHRoZSBmdXR1cmUuXG4gICAqL1xuICB2YXIgSG93bGVyR2xvYmFsID0gZnVuY3Rpb24oKSB7XG4gICAgdGhpcy5pbml0KCk7XG4gIH07XG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUgPSB7XG4gICAgLyoqXG4gICAgICogSW5pdGlhbGl6ZSB0aGUgZ2xvYmFsIEhvd2xlciBvYmplY3QuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gQ3JlYXRlIGEgZ2xvYmFsIElEIGNvdW50ZXIuXG4gICAgICBzZWxmLl9jb3VudGVyID0gMTAwMDtcblxuICAgICAgLy8gUG9vbCBvZiB1bmxvY2tlZCBIVE1MNSBBdWRpbyBvYmplY3RzLlxuICAgICAgc2VsZi5faHRtbDVBdWRpb1Bvb2wgPSBbXTtcbiAgICAgIHNlbGYuaHRtbDVQb29sU2l6ZSA9IDEwO1xuXG4gICAgICAvLyBJbnRlcm5hbCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fY29kZWNzID0ge307XG4gICAgICBzZWxmLl9ob3dscyA9IFtdO1xuICAgICAgc2VsZi5fbXV0ZWQgPSBmYWxzZTtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IDE7XG4gICAgICBzZWxmLl9jYW5QbGF5RXZlbnQgPSAnY2FucGxheXRocm91Z2gnO1xuICAgICAgc2VsZi5fbmF2aWdhdG9yID0gKHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmIHdpbmRvdy5uYXZpZ2F0b3IpID8gd2luZG93Lm5hdmlnYXRvciA6IG51bGw7XG5cbiAgICAgIC8vIFB1YmxpYyBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5tYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIHNlbGYubm9BdWRpbyA9IGZhbHNlO1xuICAgICAgc2VsZi51c2luZ1dlYkF1ZGlvID0gdHJ1ZTtcbiAgICAgIHNlbGYuYXV0b1N1c3BlbmQgPSB0cnVlO1xuICAgICAgc2VsZi5jdHggPSBudWxsO1xuXG4gICAgICAvLyBTZXQgdG8gZmFsc2UgdG8gZGlzYWJsZSB0aGUgYXV0byBhdWRpbyB1bmxvY2tlci5cbiAgICAgIHNlbGYuYXV0b1VubG9jayA9IHRydWU7XG5cbiAgICAgIC8vIFNldHVwIHRoZSB2YXJpb3VzIHN0YXRlIHZhbHVlcyBmb3IgZ2xvYmFsIHRyYWNraW5nLlxuICAgICAgc2VsZi5fc2V0dXAoKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIGdsb2JhbCB2b2x1bWUgZm9yIGFsbCBzb3VuZHMuXG4gICAgICogQHBhcmFtICB7RmxvYXR9IHZvbCBWb2x1bWUgZnJvbSAwLjAgdG8gMS4wLlxuICAgICAqIEByZXR1cm4ge0hvd2xlci9GbG9hdH0gICAgIFJldHVybnMgc2VsZiBvciBjdXJyZW50IHZvbHVtZS5cbiAgICAgKi9cbiAgICB2b2x1bWU6IGZ1bmN0aW9uKHZvbCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcbiAgICAgIHZvbCA9IHBhcnNlRmxvYXQodm9sKTtcblxuICAgICAgLy8gSWYgd2UgZG9uJ3QgaGF2ZSBhbiBBdWRpb0NvbnRleHQgY3JlYXRlZCB5ZXQsIHJ1biB0aGUgc2V0dXAuXG4gICAgICBpZiAoIXNlbGYuY3R4KSB7XG4gICAgICAgIHNldHVwQXVkaW9Db250ZXh0KCk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0eXBlb2Ygdm9sICE9PSAndW5kZWZpbmVkJyAmJiB2b2wgPj0gMCAmJiB2b2wgPD0gMSkge1xuICAgICAgICBzZWxmLl92b2x1bWUgPSB2b2w7XG5cbiAgICAgICAgLy8gRG9uJ3QgdXBkYXRlIGFueSBvZiB0aGUgbm9kZXMgaWYgd2UgYXJlIG11dGVkLlxuICAgICAgICBpZiAoc2VsZi5fbXV0ZWQpIHtcbiAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFdoZW4gdXNpbmcgV2ViIEF1ZGlvLCB3ZSBqdXN0IG5lZWQgdG8gYWRqdXN0IHRoZSBtYXN0ZXIgZ2Fpbi5cbiAgICAgICAgaWYgKHNlbGYudXNpbmdXZWJBdWRpbykge1xuICAgICAgICAgIHNlbGYubWFzdGVyR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKHZvbCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBMb29wIHRocm91Z2ggYW5kIGNoYW5nZSB2b2x1bWUgZm9yIGFsbCBIVE1MNSBhdWRpbyBub2Rlcy5cbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgaWYgKCFzZWxmLl9ob3dsc1tpXS5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgIC8vIEdldCBhbGwgb2YgdGhlIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICAgICAgICB2YXIgaWRzID0gc2VsZi5faG93bHNbaV0uX2dldFNvdW5kSWRzKCk7XG5cbiAgICAgICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBjaGFuZ2UgdGhlIHZvbHVtZXMuXG4gICAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8aWRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX2hvd2xzW2ldLl9zb3VuZEJ5SWQoaWRzW2pdKTtcblxuICAgICAgICAgICAgICBpZiAoc291bmQgJiYgc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS52b2x1bWUgPSBzb3VuZC5fdm9sdW1lICogdm9sO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmLl92b2x1bWU7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhhbmRsZSBtdXRpbmcgYW5kIHVubXV0aW5nIGdsb2JhbGx5LlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IG11dGVkIElzIG11dGVkIG9yIG5vdC5cbiAgICAgKi9cbiAgICBtdXRlOiBmdW5jdGlvbihtdXRlZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gSWYgd2UgZG9uJ3QgaGF2ZSBhbiBBdWRpb0NvbnRleHQgY3JlYXRlZCB5ZXQsIHJ1biB0aGUgc2V0dXAuXG4gICAgICBpZiAoIXNlbGYuY3R4KSB7XG4gICAgICAgIHNldHVwQXVkaW9Db250ZXh0KCk7XG4gICAgICB9XG5cbiAgICAgIHNlbGYuX211dGVkID0gbXV0ZWQ7XG5cbiAgICAgIC8vIFdpdGggV2ViIEF1ZGlvLCB3ZSBqdXN0IG5lZWQgdG8gbXV0ZSB0aGUgbWFzdGVyIGdhaW4uXG4gICAgICBpZiAoc2VsZi51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIHNlbGYubWFzdGVyR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKG11dGVkID8gMCA6IHNlbGYuX3ZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICB9XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBhbmQgbXV0ZSBhbGwgSFRNTDUgQXVkaW8gbm9kZXMuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKCFzZWxmLl9ob3dsc1tpXS5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgIHZhciBpZHMgPSBzZWxmLl9ob3dsc1tpXS5fZ2V0U291bmRJZHMoKTtcblxuICAgICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBtYXJrIHRoZSBhdWRpbyBub2RlIGFzIG11dGVkLlxuICAgICAgICAgIGZvciAodmFyIGo9MDsgajxpZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX2hvd2xzW2ldLl9zb3VuZEJ5SWQoaWRzW2pdKTtcblxuICAgICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLm11dGVkID0gKG11dGVkKSA/IHRydWUgOiBzb3VuZC5fbXV0ZWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgc3RvcHBpbmcgYWxsIHNvdW5kcyBnbG9iYWxseS5cbiAgICAgKi9cbiAgICBzdG9wOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgSG93bHMgYW5kIHN0b3AgdGhlbS5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBzZWxmLl9ob3dsc1tpXS5zdG9wKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBVbmxvYWQgYW5kIGRlc3Ryb3kgYWxsIGN1cnJlbnRseSBsb2FkZWQgSG93bCBvYmplY3RzLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICB1bmxvYWQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgZm9yICh2YXIgaT1zZWxmLl9ob3dscy5sZW5ndGgtMTsgaT49MDsgaS0tKSB7XG4gICAgICAgIHNlbGYuX2hvd2xzW2ldLnVubG9hZCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDcmVhdGUgYSBuZXcgQXVkaW9Db250ZXh0IHRvIG1ha2Ugc3VyZSBpdCBpcyBmdWxseSByZXNldC5cbiAgICAgIGlmIChzZWxmLnVzaW5nV2ViQXVkaW8gJiYgc2VsZi5jdHggJiYgdHlwZW9mIHNlbGYuY3R4LmNsb3NlICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzZWxmLmN0eC5jbG9zZSgpO1xuICAgICAgICBzZWxmLmN0eCA9IG51bGw7XG4gICAgICAgIHNldHVwQXVkaW9Db250ZXh0KCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDaGVjayBmb3IgY29kZWMgc3VwcG9ydCBvZiBzcGVjaWZpYyBleHRlbnNpb24uXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSBleHQgQXVkaW8gZmlsZSBleHRlbnRpb24uXG4gICAgICogQHJldHVybiB7Qm9vbGVhbn1cbiAgICAgKi9cbiAgICBjb2RlY3M6IGZ1bmN0aW9uKGV4dCkge1xuICAgICAgcmV0dXJuICh0aGlzIHx8IEhvd2xlcikuX2NvZGVjc1tleHQucmVwbGFjZSgvXngtLywgJycpXTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU2V0dXAgdmFyaW91cyBzdGF0ZSB2YWx1ZXMgZm9yIGdsb2JhbCB0cmFja2luZy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3NldHVwOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIEtlZXBzIHRyYWNrIG9mIHRoZSBzdXNwZW5kL3Jlc3VtZSBzdGF0ZSBvZiB0aGUgQXVkaW9Db250ZXh0LlxuICAgICAgc2VsZi5zdGF0ZSA9IHNlbGYuY3R4ID8gc2VsZi5jdHguc3RhdGUgfHwgJ3N1c3BlbmRlZCcgOiAnc3VzcGVuZGVkJztcblxuICAgICAgLy8gQXV0b21hdGljYWxseSBiZWdpbiB0aGUgMzAtc2Vjb25kIHN1c3BlbmQgcHJvY2Vzc1xuICAgICAgc2VsZi5fYXV0b1N1c3BlbmQoKTtcblxuICAgICAgLy8gQ2hlY2sgaWYgYXVkaW8gaXMgYXZhaWxhYmxlLlxuICAgICAgaWYgKCFzZWxmLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgLy8gTm8gYXVkaW8gaXMgYXZhaWxhYmxlIG9uIHRoaXMgc3lzdGVtIGlmIG5vQXVkaW8gaXMgc2V0IHRvIHRydWUuXG4gICAgICAgIGlmICh0eXBlb2YgQXVkaW8gIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHZhciB0ZXN0ID0gbmV3IEF1ZGlvKCk7XG5cbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZSBjYW5wbGF5dGhyb3VnaCBldmVudCBpcyBhdmFpbGFibGUuXG4gICAgICAgICAgICBpZiAodHlwZW9mIHRlc3Qub25jYW5wbGF5dGhyb3VnaCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgc2VsZi5fY2FuUGxheUV2ZW50ID0gJ2NhbnBsYXknO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gY2F0Y2goZSkge1xuICAgICAgICAgICAgc2VsZi5ub0F1ZGlvID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5ub0F1ZGlvID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBUZXN0IHRvIG1ha2Ugc3VyZSBhdWRpbyBpc24ndCBkaXNhYmxlZCBpbiBJbnRlcm5ldCBFeHBsb3Jlci5cbiAgICAgIHRyeSB7XG4gICAgICAgIHZhciB0ZXN0ID0gbmV3IEF1ZGlvKCk7XG4gICAgICAgIGlmICh0ZXN0Lm11dGVkKSB7XG4gICAgICAgICAgc2VsZi5ub0F1ZGlvID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfSBjYXRjaCAoZSkge31cblxuICAgICAgLy8gQ2hlY2sgZm9yIHN1cHBvcnRlZCBjb2RlY3MuXG4gICAgICBpZiAoIXNlbGYubm9BdWRpbykge1xuICAgICAgICBzZWxmLl9zZXR1cENvZGVjcygpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgZm9yIGJyb3dzZXIgc3VwcG9ydCBmb3IgdmFyaW91cyBjb2RlY3MgYW5kIGNhY2hlIHRoZSByZXN1bHRzLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfc2V0dXBDb2RlY3M6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcbiAgICAgIHZhciBhdWRpb1Rlc3QgPSBudWxsO1xuXG4gICAgICAvLyBNdXN0IHdyYXAgaW4gYSB0cnkvY2F0Y2ggYmVjYXVzZSBJRTExIGluIHNlcnZlciBtb2RlIHRocm93cyBhbiBlcnJvci5cbiAgICAgIHRyeSB7XG4gICAgICAgIGF1ZGlvVGVzdCA9ICh0eXBlb2YgQXVkaW8gIT09ICd1bmRlZmluZWQnKSA/IG5ldyBBdWRpbygpIDogbnVsbDtcbiAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgaWYgKCFhdWRpb1Rlc3QgfHwgdHlwZW9mIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSAhPT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgdmFyIG1wZWdUZXN0ID0gYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcGVnOycpLnJlcGxhY2UoL15ubyQvLCAnJyk7XG5cbiAgICAgIC8vIE9wZXJhIHZlcnNpb24gPDMzIGhhcyBtaXhlZCBNUDMgc3VwcG9ydCwgc28gd2UgbmVlZCB0byBjaGVjayBmb3IgYW5kIGJsb2NrIGl0LlxuICAgICAgdmFyIHVhID0gc2VsZi5fbmF2aWdhdG9yID8gc2VsZi5fbmF2aWdhdG9yLnVzZXJBZ2VudCA6ICcnO1xuICAgICAgdmFyIGNoZWNrT3BlcmEgPSB1YS5tYXRjaCgvT1BSXFwvKFxcZCspL2cpO1xuICAgICAgdmFyIGlzT2xkT3BlcmEgPSAoY2hlY2tPcGVyYSAmJiBwYXJzZUludChjaGVja09wZXJhWzBdLnNwbGl0KCcvJylbMV0sIDEwKSA8IDMzKTtcbiAgICAgIHZhciBjaGVja1NhZmFyaSA9IHVhLmluZGV4T2YoJ1NhZmFyaScpICE9PSAtMSAmJiB1YS5pbmRleE9mKCdDaHJvbWUnKSA9PT0gLTE7XG4gICAgICB2YXIgc2FmYXJpVmVyc2lvbiA9IHVhLm1hdGNoKC9WZXJzaW9uXFwvKC4qPykgLyk7XG4gICAgICB2YXIgaXNPbGRTYWZhcmkgPSAoY2hlY2tTYWZhcmkgJiYgc2FmYXJpVmVyc2lvbiAmJiBwYXJzZUludChzYWZhcmlWZXJzaW9uWzFdLCAxMCkgPCAxNSk7XG5cbiAgICAgIHNlbGYuX2NvZGVjcyA9IHtcbiAgICAgICAgbXAzOiAhISghaXNPbGRPcGVyYSAmJiAobXBlZ1Rlc3QgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcDM7JykucmVwbGFjZSgvXm5vJC8sICcnKSkpLFxuICAgICAgICBtcGVnOiAhIW1wZWdUZXN0LFxuICAgICAgICBvcHVzOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vb2dnOyBjb2RlY3M9XCJvcHVzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBvZ2c6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9vZ2c7IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgb2dhOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vb2dnOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIHdhdjogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby93YXY7IGNvZGVjcz1cIjFcIicpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2F2JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIGFhYzogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBjYWY6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LWNhZjsnKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBtNGE6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1tNGE7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tNGE7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG00YjogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LW00YjsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL200YjsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgbXA0OiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtbXA0OycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXA0OycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICB3ZWJhOiAhISghaXNPbGRTYWZhcmkgJiYgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby93ZWJtOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJykpLFxuICAgICAgICB3ZWJtOiAhISghaXNPbGRTYWZhcmkgJiYgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby93ZWJtOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJykpLFxuICAgICAgICBkb2xieTogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wNDsgY29kZWNzPVwiZWMtM1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgZmxhYzogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LWZsYWM7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9mbGFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpXG4gICAgICB9O1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU29tZSBicm93c2Vycy9kZXZpY2VzIHdpbGwgb25seSBhbGxvdyBhdWRpbyB0byBiZSBwbGF5ZWQgYWZ0ZXIgYSB1c2VyIGludGVyYWN0aW9uLlxuICAgICAqIEF0dGVtcHQgdG8gYXV0b21hdGljYWxseSB1bmxvY2sgYXVkaW8gb24gdGhlIGZpcnN0IHVzZXIgaW50ZXJhY3Rpb24uXG4gICAgICogQ29uY2VwdCBmcm9tOiBodHRwOi8vcGF1bGJha2F1cy5jb20vdHV0b3JpYWxzL2h0bWw1L3dlYi1hdWRpby1vbi1pb3MvXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF91bmxvY2tBdWRpbzogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBPbmx5IHJ1biB0aGlzIGlmIFdlYiBBdWRpbyBpcyBzdXBwb3J0ZWQgYW5kIGl0IGhhc24ndCBhbHJlYWR5IGJlZW4gdW5sb2NrZWQuXG4gICAgICBpZiAoc2VsZi5fYXVkaW9VbmxvY2tlZCB8fCAhc2VsZi5jdHgpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBzZWxmLl9hdWRpb1VubG9ja2VkID0gZmFsc2U7XG4gICAgICBzZWxmLmF1dG9VbmxvY2sgPSBmYWxzZTtcblxuICAgICAgLy8gU29tZSBtb2JpbGUgZGV2aWNlcy9wbGF0Zm9ybXMgaGF2ZSBkaXN0b3J0aW9uIGlzc3VlcyB3aGVuIG9wZW5pbmcvY2xvc2luZyB0YWJzIGFuZC9vciB3ZWIgdmlld3MuXG4gICAgICAvLyBCdWdzIGluIHRoZSBicm93c2VyIChlc3BlY2lhbGx5IE1vYmlsZSBTYWZhcmkpIGNhbiBjYXVzZSB0aGUgc2FtcGxlUmF0ZSB0byBjaGFuZ2UgZnJvbSA0NDEwMCB0byA0ODAwMC5cbiAgICAgIC8vIEJ5IGNhbGxpbmcgSG93bGVyLnVubG9hZCgpLCB3ZSBjcmVhdGUgYSBuZXcgQXVkaW9Db250ZXh0IHdpdGggdGhlIGNvcnJlY3Qgc2FtcGxlUmF0ZS5cbiAgICAgIGlmICghc2VsZi5fbW9iaWxlVW5sb2FkZWQgJiYgc2VsZi5jdHguc2FtcGxlUmF0ZSAhPT0gNDQxMDApIHtcbiAgICAgICAgc2VsZi5fbW9iaWxlVW5sb2FkZWQgPSB0cnVlO1xuICAgICAgICBzZWxmLnVubG9hZCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBTY3JhdGNoIGJ1ZmZlciBmb3IgZW5hYmxpbmcgaU9TIHRvIGRpc3Bvc2Ugb2Ygd2ViIGF1ZGlvIGJ1ZmZlcnMgY29ycmVjdGx5LCBhcyBwZXI6XG4gICAgICAvLyBodHRwOi8vc3RhY2tvdmVyZmxvdy5jb20vcXVlc3Rpb25zLzI0MTE5Njg0XG4gICAgICBzZWxmLl9zY3JhdGNoQnVmZmVyID0gc2VsZi5jdHguY3JlYXRlQnVmZmVyKDEsIDEsIDIyMDUwKTtcblxuICAgICAgLy8gQ2FsbCB0aGlzIG1ldGhvZCBvbiB0b3VjaCBzdGFydCB0byBjcmVhdGUgYW5kIHBsYXkgYSBidWZmZXIsXG4gICAgICAvLyB0aGVuIGNoZWNrIGlmIHRoZSBhdWRpbyBhY3R1YWxseSBwbGF5ZWQgdG8gZGV0ZXJtaW5lIGlmXG4gICAgICAvLyBhdWRpbyBoYXMgbm93IGJlZW4gdW5sb2NrZWQgb24gaU9TLCBBbmRyb2lkLCBldGMuXG4gICAgICB2YXIgdW5sb2NrID0gZnVuY3Rpb24oZSkge1xuICAgICAgICAvLyBDcmVhdGUgYSBwb29sIG9mIHVubG9ja2VkIEhUTUw1IEF1ZGlvIG9iamVjdHMgdGhhdCBjYW5cbiAgICAgICAgLy8gYmUgdXNlZCBmb3IgcGxheWluZyBzb3VuZHMgd2l0aG91dCB1c2VyIGludGVyYWN0aW9uLiBIVE1MNVxuICAgICAgICAvLyBBdWRpbyBvYmplY3RzIG11c3QgYmUgaW5kaXZpZHVhbGx5IHVubG9ja2VkLCBhcyBvcHBvc2VkXG4gICAgICAgIC8vIHRvIHRoZSBXZWJBdWRpbyBBUEkgd2hpY2ggb25seSBuZWVkcyBhIHNpbmdsZSBhY3RpdmF0aW9uLlxuICAgICAgICAvLyBUaGlzIG11c3Qgb2NjdXIgYmVmb3JlIFdlYkF1ZGlvIHNldHVwIG9yIHRoZSBzb3VyY2Uub25lbmRlZFxuICAgICAgICAvLyBldmVudCB3aWxsIG5vdCBmaXJlLlxuICAgICAgICB3aGlsZSAoc2VsZi5faHRtbDVBdWRpb1Bvb2wubGVuZ3RoIDwgc2VsZi5odG1sNVBvb2xTaXplKSB7XG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHZhciBhdWRpb05vZGUgPSBuZXcgQXVkaW8oKTtcblxuICAgICAgICAgICAgLy8gTWFyayB0aGlzIEF1ZGlvIG9iamVjdCBhcyB1bmxvY2tlZCB0byBlbnN1cmUgaXQgY2FuIGdldCByZXR1cm5lZFxuICAgICAgICAgICAgLy8gdG8gdGhlIHVubG9ja2VkIHBvb2wgd2hlbiByZWxlYXNlZC5cbiAgICAgICAgICAgIGF1ZGlvTm9kZS5fdW5sb2NrZWQgPSB0cnVlO1xuXG4gICAgICAgICAgICAvLyBBZGQgdGhlIGF1ZGlvIG5vZGUgdG8gdGhlIHBvb2wuXG4gICAgICAgICAgICBzZWxmLl9yZWxlYXNlSHRtbDVBdWRpbyhhdWRpb05vZGUpO1xuICAgICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBMb29wIHRocm91Z2ggYW55IGFzc2lnbmVkIGF1ZGlvIG5vZGVzIGFuZCB1bmxvY2sgdGhlbS5cbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgaWYgKCFzZWxmLl9ob3dsc1tpXS5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgIC8vIEdldCBhbGwgb2YgdGhlIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICAgICAgICB2YXIgaWRzID0gc2VsZi5faG93bHNbaV0uX2dldFNvdW5kSWRzKCk7XG5cbiAgICAgICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCB1bmxvY2sgdGhlIGF1ZGlvIG5vZGVzLlxuICAgICAgICAgICAgZm9yICh2YXIgaj0wOyBqPGlkcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbm9kZS5fdW5sb2NrZWQpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5fdW5sb2NrZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmxvYWQoKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEZpeCBBbmRyb2lkIGNhbiBub3QgcGxheSBpbiBzdXNwZW5kIHN0YXRlLlxuICAgICAgICBzZWxmLl9hdXRvUmVzdW1lKCk7XG5cbiAgICAgICAgLy8gQ3JlYXRlIGFuIGVtcHR5IGJ1ZmZlci5cbiAgICAgICAgdmFyIHNvdXJjZSA9IHNlbGYuY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gc2VsZi5fc2NyYXRjaEJ1ZmZlcjtcbiAgICAgICAgc291cmNlLmNvbm5lY3Qoc2VsZi5jdHguZGVzdGluYXRpb24pO1xuXG4gICAgICAgIC8vIFBsYXkgdGhlIGVtcHR5IGJ1ZmZlci5cbiAgICAgICAgaWYgKHR5cGVvZiBzb3VyY2Uuc3RhcnQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc291cmNlLm5vdGVPbigwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzb3VyY2Uuc3RhcnQoMCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDYWxsaW5nIHJlc3VtZSgpIG9uIGEgc3RhY2sgaW5pdGlhdGVkIGJ5IHVzZXIgZ2VzdHVyZSBpcyB3aGF0IGFjdHVhbGx5IHVubG9ja3MgdGhlIGF1ZGlvIG9uIEFuZHJvaWQgQ2hyb21lID49IDU1LlxuICAgICAgICBpZiAodHlwZW9mIHNlbGYuY3R4LnJlc3VtZSA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICAgIHNlbGYuY3R4LnJlc3VtZSgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0dXAgYSB0aW1lb3V0IHRvIGNoZWNrIHRoYXQgd2UgYXJlIHVubG9ja2VkIG9uIHRoZSBuZXh0IGV2ZW50IGxvb3AuXG4gICAgICAgIHNvdXJjZS5vbmVuZGVkID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc291cmNlLmRpc2Nvbm5lY3QoMCk7XG5cbiAgICAgICAgICAvLyBVcGRhdGUgdGhlIHVubG9ja2VkIHN0YXRlIGFuZCBwcmV2ZW50IHRoaXMgY2hlY2sgZnJvbSBoYXBwZW5pbmcgYWdhaW4uXG4gICAgICAgICAgc2VsZi5fYXVkaW9VbmxvY2tlZCA9IHRydWU7XG5cbiAgICAgICAgICAvLyBSZW1vdmUgdGhlIHRvdWNoIHN0YXJ0IGxpc3RlbmVyLlxuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3RvdWNoc3RhcnQnLCB1bmxvY2ssIHRydWUpO1xuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3RvdWNoZW5kJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCdjbGljaycsIHVubG9jaywgdHJ1ZSk7XG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHVubG9jaywgdHJ1ZSk7XG5cbiAgICAgICAgICAvLyBMZXQgYWxsIHNvdW5kcyBrbm93IHRoYXQgYXVkaW8gaGFzIGJlZW4gdW5sb2NrZWQuXG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBzZWxmLl9ob3dsc1tpXS5fZW1pdCgndW5sb2NrJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuICAgICAgfTtcblxuICAgICAgLy8gU2V0dXAgYSB0b3VjaCBzdGFydCBsaXN0ZW5lciB0byBhdHRlbXB0IGFuIHVubG9jayBpbi5cbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoc3RhcnQnLCB1bmxvY2ssIHRydWUpO1xuICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigndG91Y2hlbmQnLCB1bmxvY2ssIHRydWUpO1xuICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB1bmxvY2ssIHRydWUpO1xuICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHVubG9jaywgdHJ1ZSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQgYW4gdW5sb2NrZWQgSFRNTDUgQXVkaW8gb2JqZWN0IGZyb20gdGhlIHBvb2wuIElmIG5vbmUgYXJlIGxlZnQsXG4gICAgICogcmV0dXJuIGEgbmV3IEF1ZGlvIG9iamVjdCBhbmQgdGhyb3cgYSB3YXJuaW5nLlxuICAgICAqIEByZXR1cm4ge0F1ZGlvfSBIVE1MNSBBdWRpbyBvYmplY3QuXG4gICAgICovXG4gICAgX29idGFpbkh0bWw1QXVkaW86IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gUmV0dXJuIHRoZSBuZXh0IG9iamVjdCBmcm9tIHRoZSBwb29sIGlmIG9uZSBleGlzdHMuXG4gICAgICBpZiAoc2VsZi5faHRtbDVBdWRpb1Bvb2wubGVuZ3RoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLl9odG1sNUF1ZGlvUG9vbC5wb3AoKTtcbiAgICAgIH1cblxuICAgICAgLy8uQ2hlY2sgaWYgdGhlIGF1ZGlvIGlzIGxvY2tlZCBhbmQgdGhyb3cgYSB3YXJuaW5nLlxuICAgICAgdmFyIHRlc3RQbGF5ID0gbmV3IEF1ZGlvKCkucGxheSgpO1xuICAgICAgaWYgKHRlc3RQbGF5ICYmIHR5cGVvZiBQcm9taXNlICE9PSAndW5kZWZpbmVkJyAmJiAodGVzdFBsYXkgaW5zdGFuY2VvZiBQcm9taXNlIHx8IHR5cGVvZiB0ZXN0UGxheS50aGVuID09PSAnZnVuY3Rpb24nKSkge1xuICAgICAgICB0ZXN0UGxheS5jYXRjaChmdW5jdGlvbigpIHtcbiAgICAgICAgICBjb25zb2xlLndhcm4oJ0hUTUw1IEF1ZGlvIHBvb2wgZXhoYXVzdGVkLCByZXR1cm5pbmcgcG90ZW50aWFsbHkgbG9ja2VkIGF1ZGlvIG9iamVjdC4nKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBuZXcgQXVkaW8oKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJuIGFuIGFjdGl2YXRlZCBIVE1MNSBBdWRpbyBvYmplY3QgdG8gdGhlIHBvb2wuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9yZWxlYXNlSHRtbDVBdWRpbzogZnVuY3Rpb24oYXVkaW8pIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIERvbid0IGFkZCBhdWRpbyB0byB0aGUgcG9vbCBpZiB3ZSBkb24ndCBrbm93IGlmIGl0IGhhcyBiZWVuIHVubG9ja2VkLlxuICAgICAgaWYgKGF1ZGlvLl91bmxvY2tlZCkge1xuICAgICAgICBzZWxmLl9odG1sNUF1ZGlvUG9vbC5wdXNoKGF1ZGlvKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEF1dG9tYXRpY2FsbHkgc3VzcGVuZCB0aGUgV2ViIEF1ZGlvIEF1ZGlvQ29udGV4dCBhZnRlciBubyBzb3VuZCBoYXMgcGxheWVkIGZvciAzMCBzZWNvbmRzLlxuICAgICAqIFRoaXMgc2F2ZXMgcHJvY2Vzc2luZy9lbmVyZ3kgYW5kIGZpeGVzIHZhcmlvdXMgYnJvd3Nlci1zcGVjaWZpYyBidWdzIHdpdGggYXVkaW8gZ2V0dGluZyBzdHVjay5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX2F1dG9TdXNwZW5kOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKCFzZWxmLmF1dG9TdXNwZW5kIHx8ICFzZWxmLmN0eCB8fCB0eXBlb2Ygc2VsZi5jdHguc3VzcGVuZCA9PT0gJ3VuZGVmaW5lZCcgfHwgIUhvd2xlci51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgaWYgYW55IHNvdW5kcyBhcmUgcGxheWluZy5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgZm9yICh2YXIgaj0wOyBqPHNlbGYuX2hvd2xzW2ldLl9zb3VuZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3NvdW5kc1tqXS5fcGF1c2VkKSB7XG4gICAgICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9zdXNwZW5kVGltZXIpO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBzb3VuZCBoYXMgcGxheWVkIGFmdGVyIDMwIHNlY29uZHMsIHN1c3BlbmQgdGhlIGNvbnRleHQuXG4gICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBzZXRUaW1lb3V0KGZ1bmN0aW9uKCkge1xuICAgICAgICBpZiAoIXNlbGYuYXV0b1N1c3BlbmQpIHtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBudWxsO1xuICAgICAgICBzZWxmLnN0YXRlID0gJ3N1c3BlbmRpbmcnO1xuXG4gICAgICAgIC8vIEhhbmRsZSB1cGRhdGluZyB0aGUgc3RhdGUgb2YgdGhlIGF1ZGlvIGNvbnRleHQgYWZ0ZXIgc3VzcGVuZGluZy5cbiAgICAgICAgdmFyIGhhbmRsZVN1c3BlbnNpb24gPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0YXRlID0gJ3N1c3BlbmRlZCc7XG5cbiAgICAgICAgICBpZiAoc2VsZi5fcmVzdW1lQWZ0ZXJTdXNwZW5kKSB7XG4gICAgICAgICAgICBkZWxldGUgc2VsZi5fcmVzdW1lQWZ0ZXJTdXNwZW5kO1xuICAgICAgICAgICAgc2VsZi5fYXV0b1Jlc3VtZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICAvLyBFaXRoZXIgdGhlIHN0YXRlIGdldHMgc3VzcGVuZGVkIG9yIGl0IGlzIGludGVycnVwdGVkLlxuICAgICAgICAvLyBFaXRoZXIgd2F5LCB3ZSBuZWVkIHRvIHVwZGF0ZSB0aGUgc3RhdGUgdG8gc3VzcGVuZGVkLlxuICAgICAgICBzZWxmLmN0eC5zdXNwZW5kKCkudGhlbihoYW5kbGVTdXNwZW5zaW9uLCBoYW5kbGVTdXNwZW5zaW9uKTtcbiAgICAgIH0sIDMwMDAwKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEF1dG9tYXRpY2FsbHkgcmVzdW1lIHRoZSBXZWIgQXVkaW8gQXVkaW9Db250ZXh0IHdoZW4gYSBuZXcgc291bmQgaXMgcGxheWVkLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfYXV0b1Jlc3VtZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmICghc2VsZi5jdHggfHwgdHlwZW9mIHNlbGYuY3R4LnJlc3VtZSA9PT0gJ3VuZGVmaW5lZCcgfHwgIUhvd2xlci51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHNlbGYuc3RhdGUgPT09ICdydW5uaW5nJyAmJiBzZWxmLmN0eC5zdGF0ZSAhPT0gJ2ludGVycnVwdGVkJyAmJiBzZWxmLl9zdXNwZW5kVGltZXIpIHtcbiAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX3N1c3BlbmRUaW1lcik7XG4gICAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8IHNlbGYuc3RhdGUgPT09ICdydW5uaW5nJyAmJiBzZWxmLmN0eC5zdGF0ZSA9PT0gJ2ludGVycnVwdGVkJykge1xuICAgICAgICBzZWxmLmN0eC5yZXN1bWUoKS50aGVuKGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYuc3RhdGUgPSAncnVubmluZyc7XG5cbiAgICAgICAgICAvLyBFbWl0IHRvIGFsbCBIb3dscyB0aGF0IHRoZSBhdWRpbyBoYXMgcmVzdW1lZC5cbiAgICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIHNlbGYuX2hvd2xzW2ldLl9lbWl0KCdyZXN1bWUnKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmIChzZWxmLl9zdXNwZW5kVGltZXIpIHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fc3VzcGVuZFRpbWVyKTtcbiAgICAgICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuc3RhdGUgPT09ICdzdXNwZW5kaW5nJykge1xuICAgICAgICBzZWxmLl9yZXN1bWVBZnRlclN1c3BlbmQgPSB0cnVlO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG4gIH07XG5cbiAgLy8gU2V0dXAgdGhlIGdsb2JhbCBhdWRpbyBjb250cm9sbGVyLlxuICB2YXIgSG93bGVyID0gbmV3IEhvd2xlckdsb2JhbCgpO1xuXG4gIC8qKiBHcm91cCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBDcmVhdGUgYW4gYXVkaW8gZ3JvdXAgY29udHJvbGxlci5cbiAgICogQHBhcmFtIHtPYmplY3R9IG8gUGFzc2VkIGluIHByb3BlcnRpZXMgZm9yIHRoaXMgZ3JvdXAuXG4gICAqL1xuICB2YXIgSG93bCA9IGZ1bmN0aW9uKG8pIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBUaHJvdyBhbiBlcnJvciBpZiBubyBzb3VyY2UgaXMgcHJvdmlkZWQuXG4gICAgaWYgKCFvLnNyYyB8fCBvLnNyYy5sZW5ndGggPT09IDApIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ0FuIGFycmF5IG9mIHNvdXJjZSBmaWxlcyBtdXN0IGJlIHBhc3NlZCB3aXRoIGFueSBuZXcgSG93bC4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBzZWxmLmluaXQobyk7XG4gIH07XG4gIEhvd2wucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgYSBuZXcgSG93bCBncm91cCBvYmplY3QuXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBvIFBhc3NlZCBpbiBwcm9wZXJ0aWVzIGZvciB0aGlzIGdyb3VwLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgaW5pdDogZnVuY3Rpb24obykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB3ZSBkb24ndCBoYXZlIGFuIEF1ZGlvQ29udGV4dCBjcmVhdGVkIHlldCwgcnVuIHRoZSBzZXR1cC5cbiAgICAgIGlmICghSG93bGVyLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBTZXR1cCB1c2VyLWRlZmluZWQgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fYXV0b3BsYXkgPSBvLmF1dG9wbGF5IHx8IGZhbHNlO1xuICAgICAgc2VsZi5fZm9ybWF0ID0gKHR5cGVvZiBvLmZvcm1hdCAhPT0gJ3N0cmluZycpID8gby5mb3JtYXQgOiBbby5mb3JtYXRdO1xuICAgICAgc2VsZi5faHRtbDUgPSBvLmh0bWw1IHx8IGZhbHNlO1xuICAgICAgc2VsZi5fbXV0ZWQgPSBvLm11dGUgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9sb29wID0gby5sb29wIHx8IGZhbHNlO1xuICAgICAgc2VsZi5fcG9vbCA9IG8ucG9vbCB8fCA1O1xuICAgICAgc2VsZi5fcHJlbG9hZCA9ICh0eXBlb2Ygby5wcmVsb2FkID09PSAnYm9vbGVhbicgfHwgby5wcmVsb2FkID09PSAnbWV0YWRhdGEnKSA/IG8ucHJlbG9hZCA6IHRydWU7XG4gICAgICBzZWxmLl9yYXRlID0gby5yYXRlIHx8IDE7XG4gICAgICBzZWxmLl9zcHJpdGUgPSBvLnNwcml0ZSB8fCB7fTtcbiAgICAgIHNlbGYuX3NyYyA9ICh0eXBlb2Ygby5zcmMgIT09ICdzdHJpbmcnKSA/IG8uc3JjIDogW28uc3JjXTtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IG8udm9sdW1lICE9PSB1bmRlZmluZWQgPyBvLnZvbHVtZSA6IDE7XG4gICAgICBzZWxmLl94aHIgPSB7XG4gICAgICAgIG1ldGhvZDogby54aHIgJiYgby54aHIubWV0aG9kID8gby54aHIubWV0aG9kIDogJ0dFVCcsXG4gICAgICAgIGhlYWRlcnM6IG8ueGhyICYmIG8ueGhyLmhlYWRlcnMgPyBvLnhoci5oZWFkZXJzIDogbnVsbCxcbiAgICAgICAgd2l0aENyZWRlbnRpYWxzOiBvLnhociAmJiBvLnhoci53aXRoQ3JlZGVudGlhbHMgPyBvLnhoci53aXRoQ3JlZGVudGlhbHMgOiBmYWxzZSxcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGFsbCBvdGhlciBkZWZhdWx0IHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9kdXJhdGlvbiA9IDA7XG4gICAgICBzZWxmLl9zdGF0ZSA9ICd1bmxvYWRlZCc7XG4gICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgIHNlbGYuX2VuZFRpbWVycyA9IHt9O1xuICAgICAgc2VsZi5fcXVldWUgPSBbXTtcbiAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG5cbiAgICAgIC8vIFNldHVwIGV2ZW50IGxpc3RlbmVycy5cbiAgICAgIHNlbGYuX29uZW5kID0gby5vbmVuZCA/IFt7Zm46IG8ub25lbmR9XSA6IFtdO1xuICAgICAgc2VsZi5fb25mYWRlID0gby5vbmZhZGUgPyBbe2ZuOiBvLm9uZmFkZX1dIDogW107XG4gICAgICBzZWxmLl9vbmxvYWQgPSBvLm9ubG9hZCA/IFt7Zm46IG8ub25sb2FkfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ubG9hZGVycm9yID0gby5vbmxvYWRlcnJvciA/IFt7Zm46IG8ub25sb2FkZXJyb3J9XSA6IFtdO1xuICAgICAgc2VsZi5fb25wbGF5ZXJyb3IgPSBvLm9ucGxheWVycm9yID8gW3tmbjogby5vbnBsYXllcnJvcn1dIDogW107XG4gICAgICBzZWxmLl9vbnBhdXNlID0gby5vbnBhdXNlID8gW3tmbjogby5vbnBhdXNlfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucGxheSA9IG8ub25wbGF5ID8gW3tmbjogby5vbnBsYXl9XSA6IFtdO1xuICAgICAgc2VsZi5fb25zdG9wID0gby5vbnN0b3AgPyBbe2ZuOiBvLm9uc3RvcH1dIDogW107XG4gICAgICBzZWxmLl9vbm11dGUgPSBvLm9ubXV0ZSA/IFt7Zm46IG8ub25tdXRlfV0gOiBbXTtcbiAgICAgIHNlbGYuX29udm9sdW1lID0gby5vbnZvbHVtZSA/IFt7Zm46IG8ub252b2x1bWV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25yYXRlID0gby5vbnJhdGUgPyBbe2ZuOiBvLm9ucmF0ZX1dIDogW107XG4gICAgICBzZWxmLl9vbnNlZWsgPSBvLm9uc2VlayA/IFt7Zm46IG8ub25zZWVrfV0gOiBbXTtcbiAgICAgIHNlbGYuX29udW5sb2NrID0gby5vbnVubG9jayA/IFt7Zm46IG8ub251bmxvY2t9XSA6IFtdO1xuICAgICAgc2VsZi5fb25yZXN1bWUgPSBbXTtcblxuICAgICAgLy8gV2ViIEF1ZGlvIG9yIEhUTUw1IEF1ZGlvP1xuICAgICAgc2VsZi5fd2ViQXVkaW8gPSBIb3dsZXIudXNpbmdXZWJBdWRpbyAmJiAhc2VsZi5faHRtbDU7XG5cbiAgICAgIC8vIEF1dG9tYXRpY2FsbHkgdHJ5IHRvIGVuYWJsZSBhdWRpby5cbiAgICAgIGlmICh0eXBlb2YgSG93bGVyLmN0eCAhPT0gJ3VuZGVmaW5lZCcgJiYgSG93bGVyLmN0eCAmJiBIb3dsZXIuYXV0b1VubG9jaykge1xuICAgICAgICBIb3dsZXIuX3VubG9ja0F1ZGlvKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEtlZXAgdHJhY2sgb2YgdGhpcyBIb3dsIGdyb3VwIGluIHRoZSBnbG9iYWwgY29udHJvbGxlci5cbiAgICAgIEhvd2xlci5faG93bHMucHVzaChzZWxmKTtcblxuICAgICAgLy8gSWYgdGhleSBzZWxlY3RlZCBhdXRvcGxheSwgYWRkIGEgcGxheSBldmVudCB0byB0aGUgbG9hZCBxdWV1ZS5cbiAgICAgIGlmIChzZWxmLl9hdXRvcGxheSkge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3BsYXknLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnBsYXkoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICAvLyBMb2FkIHRoZSBzb3VyY2UgZmlsZSB1bmxlc3Mgb3RoZXJ3aXNlIHNwZWNpZmllZC5cbiAgICAgIGlmIChzZWxmLl9wcmVsb2FkICYmIHNlbGYuX3ByZWxvYWQgIT09ICdub25lJykge1xuICAgICAgICBzZWxmLmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExvYWQgdGhlIGF1ZGlvIGZpbGUuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIGxvYWQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHVybCA9IG51bGw7XG5cbiAgICAgIC8vIElmIG5vIGF1ZGlvIGlzIGF2YWlsYWJsZSwgcXVpdCBpbW1lZGlhdGVseS5cbiAgICAgIGlmIChIb3dsZXIubm9BdWRpbykge1xuICAgICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnTm8gYXVkaW8gc3VwcG9ydC4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBNYWtlIHN1cmUgb3VyIHNvdXJjZSBpcyBpbiBhbiBhcnJheS5cbiAgICAgIGlmICh0eXBlb2Ygc2VsZi5fc3JjID09PSAnc3RyaW5nJykge1xuICAgICAgICBzZWxmLl9zcmMgPSBbc2VsZi5fc3JjXTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIHRoZSBzb3VyY2VzIGFuZCBwaWNrIHRoZSBmaXJzdCBvbmUgdGhhdCBpcyBjb21wYXRpYmxlLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NyYy5sZW5ndGg7IGkrKykge1xuICAgICAgICB2YXIgZXh0LCBzdHI7XG5cbiAgICAgICAgaWYgKHNlbGYuX2Zvcm1hdCAmJiBzZWxmLl9mb3JtYXRbaV0pIHtcbiAgICAgICAgICAvLyBJZiBhbiBleHRlbnNpb24gd2FzIHNwZWNpZmllZCwgdXNlIHRoYXQgaW5zdGVhZC5cbiAgICAgICAgICBleHQgPSBzZWxmLl9mb3JtYXRbaV07XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSBzb3VyY2UgaXMgYSBzdHJpbmcuXG4gICAgICAgICAgc3RyID0gc2VsZi5fc3JjW2ldO1xuICAgICAgICAgIGlmICh0eXBlb2Ygc3RyICE9PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ05vbi1zdHJpbmcgZm91bmQgaW4gc2VsZWN0ZWQgYXVkaW8gc291cmNlcyAtIGlnbm9yaW5nLicpO1xuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gRXh0cmFjdCB0aGUgZmlsZSBleHRlbnNpb24gZnJvbSB0aGUgVVJMIG9yIGJhc2U2NCBkYXRhIFVSSS5cbiAgICAgICAgICBleHQgPSAvXmRhdGE6YXVkaW9cXC8oW147LF0rKTsvaS5leGVjKHN0cik7XG4gICAgICAgICAgaWYgKCFleHQpIHtcbiAgICAgICAgICAgIGV4dCA9IC9cXC4oW14uXSspJC8uZXhlYyhzdHIuc3BsaXQoJz8nLCAxKVswXSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKGV4dCkge1xuICAgICAgICAgICAgZXh0ID0gZXh0WzFdLnRvTG93ZXJDYXNlKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9nIGEgd2FybmluZyBpZiBubyBleHRlbnNpb24gd2FzIGZvdW5kLlxuICAgICAgICBpZiAoIWV4dCkge1xuICAgICAgICAgIGNvbnNvbGUud2FybignTm8gZmlsZSBleHRlbnNpb24gd2FzIGZvdW5kLiBDb25zaWRlciB1c2luZyB0aGUgXCJmb3JtYXRcIiBwcm9wZXJ0eSBvciBzcGVjaWZ5IGFuIGV4dGVuc2lvbi4nKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENoZWNrIGlmIHRoaXMgZXh0ZW5zaW9uIGlzIGF2YWlsYWJsZS5cbiAgICAgICAgaWYgKGV4dCAmJiBIb3dsZXIuY29kZWNzKGV4dCkpIHtcbiAgICAgICAgICB1cmwgPSBzZWxmLl9zcmNbaV07XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKCF1cmwpIHtcbiAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ05vIGNvZGVjIHN1cHBvcnQgZm9yIHNlbGVjdGVkIGF1ZGlvIHNvdXJjZXMuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgc2VsZi5fc3JjID0gdXJsO1xuICAgICAgc2VsZi5fc3RhdGUgPSAnbG9hZGluZyc7XG5cbiAgICAgIC8vIElmIHRoZSBob3N0aW5nIHBhZ2UgaXMgSFRUUFMgYW5kIHRoZSBzb3VyY2UgaXNuJ3QsXG4gICAgICAvLyBkcm9wIGRvd24gdG8gSFRNTDUgQXVkaW8gdG8gYXZvaWQgTWl4ZWQgQ29udGVudCBlcnJvcnMuXG4gICAgICBpZiAod2luZG93LmxvY2F0aW9uLnByb3RvY29sID09PSAnaHR0cHM6JyAmJiB1cmwuc2xpY2UoMCwgNSkgPT09ICdodHRwOicpIHtcbiAgICAgICAgc2VsZi5faHRtbDUgPSB0cnVlO1xuICAgICAgICBzZWxmLl93ZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgfVxuXG4gICAgICAvLyBDcmVhdGUgYSBuZXcgc291bmQgb2JqZWN0IGFuZCBhZGQgaXQgdG8gdGhlIHBvb2wuXG4gICAgICBuZXcgU291bmQoc2VsZik7XG5cbiAgICAgIC8vIExvYWQgYW5kIGRlY29kZSB0aGUgYXVkaW8gZGF0YSBmb3IgcGxheWJhY2suXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgbG9hZEJ1ZmZlcihzZWxmKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFBsYXkgYSBzb3VuZCBvciByZXN1bWUgcHJldmlvdXMgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7U3RyaW5nL051bWJlcn0gc3ByaXRlICAgU3ByaXRlIG5hbWUgZm9yIHNwcml0ZSBwbGF5YmFjayBvciBzb3VuZCBpZCB0byBjb250aW51ZSBwcmV2aW91cy5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBpbnRlcm5hbCBJbnRlcm5hbCBVc2U6IHRydWUgcHJldmVudHMgZXZlbnQgZmlyaW5nLlxuICAgICAqIEByZXR1cm4ge051bWJlcn0gICAgICAgICAgU291bmQgSUQuXG4gICAgICovXG4gICAgcGxheTogZnVuY3Rpb24oc3ByaXRlLCBpbnRlcm5hbCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGlkID0gbnVsbDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIGlmIGEgc3ByaXRlLCBzb3VuZCBpZCBvciBub3RoaW5nIHdhcyBwYXNzZWRcbiAgICAgIGlmICh0eXBlb2Ygc3ByaXRlID09PSAnbnVtYmVyJykge1xuICAgICAgICBpZCA9IHNwcml0ZTtcbiAgICAgICAgc3ByaXRlID0gbnVsbDtcbiAgICAgIH0gZWxzZSBpZiAodHlwZW9mIHNwcml0ZSA9PT0gJ3N0cmluZycgJiYgc2VsZi5fc3RhdGUgPT09ICdsb2FkZWQnICYmICFzZWxmLl9zcHJpdGVbc3ByaXRlXSkge1xuICAgICAgICAvLyBJZiB0aGUgcGFzc2VkIHNwcml0ZSBkb2Vzbid0IGV4aXN0LCBkbyBub3RoaW5nLlxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZWxzZSBpZiAodHlwZW9mIHNwcml0ZSA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgLy8gVXNlIHRoZSBkZWZhdWx0IHNvdW5kIHNwcml0ZSAocGxheXMgdGhlIGZ1bGwgYXVkaW8gbGVuZ3RoKS5cbiAgICAgICAgc3ByaXRlID0gJ19fZGVmYXVsdCc7XG5cbiAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSBzaW5nbGUgcGF1c2VkIHNvdW5kIHRoYXQgaXNuJ3QgZW5kZWQuXG4gICAgICAgIC8vIElmIHRoZXJlIGlzLCBwbGF5IHRoYXQgc291bmQuIElmIG5vdCwgY29udGludWUgYXMgdXN1YWwuXG4gICAgICAgIGlmICghc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICB2YXIgbnVtID0gMDtcbiAgICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9wYXVzZWQgJiYgIXNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICAgICAgbnVtKys7XG4gICAgICAgICAgICAgIGlkID0gc2VsZi5fc291bmRzW2ldLl9pZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAobnVtID09PSAxKSB7XG4gICAgICAgICAgICBzcHJpdGUgPSBudWxsO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBpZCA9IG51bGw7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEdldCB0aGUgc2VsZWN0ZWQgbm9kZSwgb3IgZ2V0IG9uZSBmcm9tIHRoZSBwb29sLlxuICAgICAgdmFyIHNvdW5kID0gaWQgPyBzZWxmLl9zb3VuZEJ5SWQoaWQpIDogc2VsZi5faW5hY3RpdmVTb3VuZCgpO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgZG9lc24ndCBleGlzdCwgZG8gbm90aGluZy5cbiAgICAgIGlmICghc291bmQpIHtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9XG5cbiAgICAgIC8vIFNlbGVjdCB0aGUgc3ByaXRlIGRlZmluaXRpb24uXG4gICAgICBpZiAoaWQgJiYgIXNwcml0ZSkge1xuICAgICAgICBzcHJpdGUgPSBzb3VuZC5fc3ByaXRlIHx8ICdfX2RlZmF1bHQnO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgd2UgbXVzdCB3YWl0IHRvIGdldCB0aGUgYXVkaW8ncyBkdXJhdGlvbi5cbiAgICAgIC8vIFdlIGFsc28gbmVlZCB0byB3YWl0IHRvIG1ha2Ugc3VyZSB3ZSBkb24ndCBydW4gaW50byByYWNlIGNvbmRpdGlvbnMgd2l0aFxuICAgICAgLy8gdGhlIG9yZGVyIG9mIGZ1bmN0aW9uIGNhbGxzLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgICAvLyBTZXQgdGhlIHNwcml0ZSB2YWx1ZSBvbiB0aGlzIHNvdW5kLlxuICAgICAgICBzb3VuZC5fc3ByaXRlID0gc3ByaXRlO1xuXG4gICAgICAgIC8vIE1hcmsgdGhpcyBzb3VuZCBhcyBub3QgZW5kZWQgaW4gY2FzZSBhbm90aGVyIHNvdW5kIGlzIHBsYXllZCBiZWZvcmUgdGhpcyBvbmUgbG9hZHMuXG4gICAgICAgIHNvdW5kLl9lbmRlZCA9IGZhbHNlO1xuXG4gICAgICAgIC8vIEFkZCB0aGUgc291bmQgdG8gdGhlIHF1ZXVlIHRvIGJlIHBsYXllZCBvbiBsb2FkLlxuICAgICAgICB2YXIgc291bmRJZCA9IHNvdW5kLl9pZDtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdwbGF5JyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wbGF5KHNvdW5kSWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNvdW5kSWQ7XG4gICAgICB9XG5cbiAgICAgIC8vIERvbid0IHBsYXkgdGhlIHNvdW5kIGlmIGFuIGlkIHdhcyBwYXNzZWQgYW5kIGl0IGlzIGFscmVhZHkgcGxheWluZy5cbiAgICAgIGlmIChpZCAmJiAhc291bmQuX3BhdXNlZCkge1xuICAgICAgICAvLyBUcmlnZ2VyIHRoZSBwbGF5IGV2ZW50LCBpbiBvcmRlciB0byBrZWVwIGl0ZXJhdGluZyB0aHJvdWdoIHF1ZXVlLlxuICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgc2VsZi5fbG9hZFF1ZXVlKCdwbGF5Jyk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gc291bmQuX2lkO1xuICAgICAgfVxuXG4gICAgICAvLyBNYWtlIHN1cmUgdGhlIEF1ZGlvQ29udGV4dCBpc24ndCBzdXNwZW5kZWQsIGFuZCByZXN1bWUgaXQgaWYgaXQgaXMuXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgSG93bGVyLl9hdXRvUmVzdW1lKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIERldGVybWluZSBob3cgbG9uZyB0byBwbGF5IGZvciBhbmQgd2hlcmUgdG8gc3RhcnQgcGxheWluZy5cbiAgICAgIHZhciBzZWVrID0gTWF0aC5tYXgoMCwgc291bmQuX3NlZWsgPiAwID8gc291bmQuX3NlZWsgOiBzZWxmLl9zcHJpdGVbc3ByaXRlXVswXSAvIDEwMDApO1xuICAgICAgdmFyIGR1cmF0aW9uID0gTWF0aC5tYXgoMCwgKChzZWxmLl9zcHJpdGVbc3ByaXRlXVswXSArIHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzFdKSAvIDEwMDApIC0gc2Vlayk7XG4gICAgICB2YXIgdGltZW91dCA9IChkdXJhdGlvbiAqIDEwMDApIC8gTWF0aC5hYnMoc291bmQuX3JhdGUpO1xuICAgICAgdmFyIHN0YXJ0ID0gc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gLyAxMDAwO1xuICAgICAgdmFyIHN0b3AgPSAoc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gKyBzZWxmLl9zcHJpdGVbc3ByaXRlXVsxXSkgLyAxMDAwO1xuICAgICAgc291bmQuX3Nwcml0ZSA9IHNwcml0ZTtcblxuICAgICAgLy8gTWFyayB0aGUgc291bmQgYXMgZW5kZWQgaW5zdGFudGx5IHNvIHRoYXQgdGhpcyBhc3luYyBwbGF5YmFja1xuICAgICAgLy8gZG9lc24ndCBnZXQgZ3JhYmJlZCBieSBhbm90aGVyIGNhbGwgdG8gcGxheSB3aGlsZSB0aGlzIG9uZSB3YWl0cyB0byBzdGFydC5cbiAgICAgIHNvdW5kLl9lbmRlZCA9IGZhbHNlO1xuXG4gICAgICAvLyBVcGRhdGUgdGhlIHBhcmFtZXRlcnMgb2YgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNldFBhcmFtcyA9IGZ1bmN0aW9uKCkge1xuICAgICAgICBzb3VuZC5fcGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHNvdW5kLl9zZWVrID0gc2VlaztcbiAgICAgICAgc291bmQuX3N0YXJ0ID0gc3RhcnQ7XG4gICAgICAgIHNvdW5kLl9zdG9wID0gc3RvcDtcbiAgICAgICAgc291bmQuX2xvb3AgPSAhIShzb3VuZC5fbG9vcCB8fCBzZWxmLl9zcHJpdGVbc3ByaXRlXVsyXSk7XG4gICAgICB9O1xuXG4gICAgICAvLyBFbmQgdGhlIHNvdW5kIGluc3RhbnRseSBpZiBzZWVrIGlzIGF0IHRoZSBlbmQuXG4gICAgICBpZiAoc2VlayA+PSBzdG9wKSB7XG4gICAgICAgIHNlbGYuX2VuZGVkKHNvdW5kKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBCZWdpbiB0aGUgYWN0dWFsIHBsYXliYWNrLlxuICAgICAgdmFyIG5vZGUgPSBzb3VuZC5fbm9kZTtcbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAvLyBGaXJlIHRoaXMgd2hlbiB0aGUgc291bmQgaXMgcmVhZHkgdG8gcGxheSB0byBiZWdpbiBXZWIgQXVkaW8gcGxheWJhY2suXG4gICAgICAgIHZhciBwbGF5V2ViQXVkaW8gPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgIHNldFBhcmFtcygpO1xuICAgICAgICAgIHNlbGYuX3JlZnJlc2hCdWZmZXIoc291bmQpO1xuXG4gICAgICAgICAgLy8gU2V0dXAgdGhlIHBsYXliYWNrIHBhcmFtcy5cbiAgICAgICAgICB2YXIgdm9sID0gKHNvdW5kLl9tdXRlZCB8fCBzZWxmLl9tdXRlZCkgPyAwIDogc291bmQuX3ZvbHVtZTtcbiAgICAgICAgICBub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUodm9sLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICBzb3VuZC5fcGxheVN0YXJ0ID0gSG93bGVyLmN0eC5jdXJyZW50VGltZTtcblxuICAgICAgICAgIC8vIFBsYXkgdGhlIHNvdW5kIHVzaW5nIHRoZSBzdXBwb3J0ZWQgbWV0aG9kLlxuICAgICAgICAgIGlmICh0eXBlb2Ygbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICBzb3VuZC5fbG9vcCA/IG5vZGUuYnVmZmVyU291cmNlLm5vdGVHcmFpbk9uKDAsIHNlZWssIDg2NDAwKSA6IG5vZGUuYnVmZmVyU291cmNlLm5vdGVHcmFpbk9uKDAsIHNlZWssIGR1cmF0aW9uKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc291bmQuX2xvb3AgPyBub2RlLmJ1ZmZlclNvdXJjZS5zdGFydCgwLCBzZWVrLCA4NjQwMCkgOiBub2RlLmJ1ZmZlclNvdXJjZS5zdGFydCgwLCBzZWVrLCBkdXJhdGlvbik7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gU3RhcnQgYSBuZXcgdGltZXIgaWYgbm9uZSBpcyBwcmVzZW50LlxuICAgICAgICAgIGlmICh0aW1lb3V0ICE9PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICBzZXRUaW1lb3V0KGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgICAgICAgICB9LCAwKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgaWYgKEhvd2xlci5zdGF0ZSA9PT0gJ3J1bm5pbmcnICYmIEhvd2xlci5jdHguc3RhdGUgIT09ICdpbnRlcnJ1cHRlZCcpIHtcbiAgICAgICAgICBwbGF5V2ViQXVkaW8oKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IHRydWU7XG5cbiAgICAgICAgICAvLyBXYWl0IGZvciB0aGUgYXVkaW8gY29udGV4dCB0byByZXN1bWUgYmVmb3JlIHBsYXlpbmcuXG4gICAgICAgICAgc2VsZi5vbmNlKCdyZXN1bWUnLCBwbGF5V2ViQXVkaW8pO1xuXG4gICAgICAgICAgLy8gQ2FuY2VsIHRoZSBlbmQgdGltZXIuXG4gICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBGaXJlIHRoaXMgd2hlbiB0aGUgc291bmQgaXMgcmVhZHkgdG8gcGxheSB0byBiZWdpbiBIVE1MNSBBdWRpbyBwbGF5YmFjay5cbiAgICAgICAgdmFyIHBsYXlIdG1sNSA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIG5vZGUuY3VycmVudFRpbWUgPSBzZWVrO1xuICAgICAgICAgIG5vZGUubXV0ZWQgPSBzb3VuZC5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQgfHwgSG93bGVyLl9tdXRlZCB8fCBub2RlLm11dGVkO1xuICAgICAgICAgIG5vZGUudm9sdW1lID0gc291bmQuX3ZvbHVtZSAqIEhvd2xlci52b2x1bWUoKTtcbiAgICAgICAgICBub2RlLnBsYXliYWNrUmF0ZSA9IHNvdW5kLl9yYXRlO1xuXG4gICAgICAgICAgLy8gU29tZSBicm93c2VycyB3aWxsIHRocm93IGFuIGVycm9yIGlmIHRoaXMgaXMgY2FsbGVkIHdpdGhvdXQgdXNlciBpbnRlcmFjdGlvbi5cbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdmFyIHBsYXkgPSBub2RlLnBsYXkoKTtcblxuICAgICAgICAgICAgLy8gU3VwcG9ydCBvbGRlciBicm93c2VycyB0aGF0IGRvbid0IHN1cHBvcnQgcHJvbWlzZXMsIGFuZCB0aHVzIGRvbid0IGhhdmUgdGhpcyBpc3N1ZS5cbiAgICAgICAgICAgIGlmIChwbGF5ICYmIHR5cGVvZiBQcm9taXNlICE9PSAndW5kZWZpbmVkJyAmJiAocGxheSBpbnN0YW5jZW9mIFByb21pc2UgfHwgdHlwZW9mIHBsYXkudGhlbiA9PT0gJ2Z1bmN0aW9uJykpIHtcbiAgICAgICAgICAgICAgLy8gSW1wbGVtZW50cyBhIGxvY2sgdG8gcHJldmVudCBET01FeGNlcHRpb246IFRoZSBwbGF5KCkgcmVxdWVzdCB3YXMgaW50ZXJydXB0ZWQgYnkgYSBjYWxsIHRvIHBhdXNlKCkuXG4gICAgICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gdHJ1ZTtcblxuICAgICAgICAgICAgICAvLyBTZXQgcGFyYW0gdmFsdWVzIGltbWVkaWF0ZWx5LlxuICAgICAgICAgICAgICBzZXRQYXJhbXMoKTtcblxuICAgICAgICAgICAgICAvLyBSZWxlYXNlcyB0aGUgbG9jayBhbmQgZXhlY3V0ZXMgcXVldWVkIGFjdGlvbnMuXG4gICAgICAgICAgICAgIHBsYXlcbiAgICAgICAgICAgICAgICAudGhlbihmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG4gICAgICAgICAgICAgICAgICBub2RlLl91bmxvY2tlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXknLCBzb3VuZC5faWQpO1xuICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgICAgICAuY2F0Y2goZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheWVycm9yJywgc291bmQuX2lkLCAnUGxheWJhY2sgd2FzIHVuYWJsZSB0byBzdGFydC4gVGhpcyBpcyBtb3N0IGNvbW1vbmx5IGFuIGlzc3VlICcgK1xuICAgICAgICAgICAgICAgICAgICAnb24gbW9iaWxlIGRldmljZXMgYW5kIENocm9tZSB3aGVyZSBwbGF5YmFjayB3YXMgbm90IHdpdGhpbiBhIHVzZXIgaW50ZXJhY3Rpb24uJyk7XG5cbiAgICAgICAgICAgICAgICAgIC8vIFJlc2V0IHRoZSBlbmRlZCBhbmQgcGF1c2VkIHZhbHVlcy5cbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG4gICAgICAgICAgICAgIHNldFBhcmFtcygpO1xuICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gU2V0dGluZyByYXRlIGJlZm9yZSBwbGF5aW5nIHdvbid0IHdvcmsgaW4gSUUsIHNvIHdlIHNldCBpdCBhZ2FpbiBoZXJlLlxuICAgICAgICAgICAgbm9kZS5wbGF5YmFja1JhdGUgPSBzb3VuZC5fcmF0ZTtcblxuICAgICAgICAgICAgLy8gSWYgdGhlIG5vZGUgaXMgc3RpbGwgcGF1c2VkLCB0aGVuIHdlIGNhbiBhc3N1bWUgdGhlcmUgd2FzIGEgcGxheWJhY2sgaXNzdWUuXG4gICAgICAgICAgICBpZiAobm9kZS5wYXVzZWQpIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheWVycm9yJywgc291bmQuX2lkLCAnUGxheWJhY2sgd2FzIHVuYWJsZSB0byBzdGFydC4gVGhpcyBpcyBtb3N0IGNvbW1vbmx5IGFuIGlzc3VlICcgK1xuICAgICAgICAgICAgICAgICdvbiBtb2JpbGUgZGV2aWNlcyBhbmQgQ2hyb21lIHdoZXJlIHBsYXliYWNrIHdhcyBub3Qgd2l0aGluIGEgdXNlciBpbnRlcmFjdGlvbi4nKTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBTZXR1cCB0aGUgZW5kIHRpbWVyIG9uIHNwcml0ZXMgb3IgbGlzdGVuIGZvciB0aGUgZW5kZWQgZXZlbnQuXG4gICAgICAgICAgICBpZiAoc3ByaXRlICE9PSAnX19kZWZhdWx0JyB8fCBzb3VuZC5fbG9vcCkge1xuICAgICAgICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgICAvLyBGaXJlIGVuZGVkIG9uIHRoaXMgYXVkaW8gbm9kZS5cbiAgICAgICAgICAgICAgICBzZWxmLl9lbmRlZChzb3VuZCk7XG5cbiAgICAgICAgICAgICAgICAvLyBDbGVhciB0aGlzIGxpc3RlbmVyLlxuICAgICAgICAgICAgICAgIG5vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSwgZmFsc2UpO1xuICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICBub2RlLmFkZEV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0sIGZhbHNlKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gSWYgdGhpcyBpcyBzdHJlYW1pbmcgYXVkaW8sIG1ha2Ugc3VyZSB0aGUgc3JjIGlzIHNldCBhbmQgbG9hZCBhZ2Fpbi5cbiAgICAgICAgaWYgKG5vZGUuc3JjID09PSAnZGF0YTphdWRpby93YXY7YmFzZTY0LFVrbEdSaWdBQUFCWFFWWkZabTEwSUJJQUFBQUJBQUVBUkt3QUFJaFlBUUFDQUJBQUFBQmtZWFJoQWdBQUFBRUEnKSB7XG4gICAgICAgICAgbm9kZS5zcmMgPSBzZWxmLl9zcmM7XG4gICAgICAgICAgbm9kZS5sb2FkKCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBQbGF5IGltbWVkaWF0ZWx5IGlmIHJlYWR5LCBvciB3YWl0IGZvciB0aGUgJ2NhbnBsYXl0aHJvdWdoJ2UgdmVudC5cbiAgICAgICAgdmFyIGxvYWRlZE5vUmVhZHlTdGF0ZSA9ICh3aW5kb3cgJiYgd2luZG93LmVqZWN0YSkgfHwgKCFub2RlLnJlYWR5U3RhdGUgJiYgSG93bGVyLl9uYXZpZ2F0b3IuaXNDb2Nvb25KUyk7XG4gICAgICAgIGlmIChub2RlLnJlYWR5U3RhdGUgPj0gMyB8fCBsb2FkZWROb1JlYWR5U3RhdGUpIHtcbiAgICAgICAgICBwbGF5SHRtbDUoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IHRydWU7XG4gICAgICAgICAgc2VsZi5fc3RhdGUgPSAnbG9hZGluZyc7XG5cbiAgICAgICAgICB2YXIgbGlzdGVuZXIgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRlZCc7XG4gICAgICAgICAgICBcbiAgICAgICAgICAgIC8vIEJlZ2luIHBsYXliYWNrLlxuICAgICAgICAgICAgcGxheUh0bWw1KCk7XG5cbiAgICAgICAgICAgIC8vIENsZWFyIHRoaXMgbGlzdGVuZXIuXG4gICAgICAgICAgICBub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIGxpc3RlbmVyLCBmYWxzZSk7XG4gICAgICAgICAgfTtcbiAgICAgICAgICBub2RlLmFkZEV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIGxpc3RlbmVyLCBmYWxzZSk7XG5cbiAgICAgICAgICAvLyBDYW5jZWwgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNvdW5kLl9pZDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUGF1c2UgcGxheWJhY2sgYW5kIHNhdmUgY3VycmVudCBwb3NpdGlvbi5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBJRCAoZW1wdHkgdG8gcGF1c2UgYWxsIGluIGdyb3VwKS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIHBhdXNlOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCBvciBhIHBsYXkoKSBwcm9taXNlIGlzIHBlbmRpbmcsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBwYXVzZSB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAncGF1c2UnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnBhdXNlKGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBwYXVzZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIENsZWFyIHRoZSBlbmQgdGltZXIuXG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWRzW2ldKTtcblxuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQgJiYgIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgICAgICAvLyBSZXNldCB0aGUgc2VlayBwb3NpdGlvbi5cbiAgICAgICAgICBzb3VuZC5fc2VlayA9IHNlbGYuc2VlayhpZHNbaV0pO1xuICAgICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IDA7XG4gICAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG5cbiAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkc1tpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHNvdW5kIGhhcyBiZWVuIGNyZWF0ZWQuXG4gICAgICAgICAgICAgIGlmICghc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5ub3RlT2ZmKDApO1xuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wKDApO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgLy8gQ2xlYW4gdXAgdGhlIGJ1ZmZlciBzb3VyY2UuXG4gICAgICAgICAgICAgIHNlbGYuX2NsZWFuQnVmZmVyKHNvdW5kLl9ub2RlKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoIWlzTmFOKHNvdW5kLl9ub2RlLmR1cmF0aW9uKSB8fCBzb3VuZC5fbm9kZS5kdXJhdGlvbiA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUucGF1c2UoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBGaXJlIHRoZSBwYXVzZSBldmVudCwgdW5sZXNzIGB0cnVlYCBpcyBwYXNzZWQgYXMgdGhlIDJuZCBhcmd1bWVudC5cbiAgICAgICAgaWYgKCFhcmd1bWVudHNbMV0pIHtcbiAgICAgICAgICBzZWxmLl9lbWl0KCdwYXVzZScsIHNvdW5kID8gc291bmQuX2lkIDogbnVsbCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFN0b3AgcGxheWJhY2sgYW5kIHJlc2V0IHRvIHN0YXJ0LlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIElEIChlbXB0eSB0byBzdG9wIGFsbCBpbiBncm91cCkuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaW50ZXJuYWwgSW50ZXJuYWwgVXNlOiB0cnVlIHByZXZlbnRzIGV2ZW50IGZpcmluZy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIHN0b3A6IGZ1bmN0aW9uKGlkLCBpbnRlcm5hbCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIHN0b3Agd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3N0b3AnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnN0b3AoaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIHN0b3BwZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIENsZWFyIHRoZSBlbmQgdGltZXIuXG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWRzW2ldKTtcblxuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAvLyBSZXNldCB0aGUgc2VlayBwb3NpdGlvbi5cbiAgICAgICAgICBzb3VuZC5fc2VlayA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IDA7XG4gICAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG4gICAgICAgICAgc291bmQuX2VuZGVkID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFN0b3AgY3VycmVudGx5IHJ1bm5pbmcgZmFkZXMuXG4gICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRzW2ldKTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgc291bmQncyBBdWRpb0J1ZmZlclNvdXJjZU5vZGUgaGFzIGJlZW4gY3JlYXRlZC5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX25vZGUuYnVmZmVyU291cmNlLnN0b3AgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uubm90ZU9mZigwKTtcbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnN0b3AoMCk7XG4gICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgLy8gQ2xlYW4gdXAgdGhlIGJ1ZmZlciBzb3VyY2UuXG4gICAgICAgICAgICAgICAgc2VsZi5fY2xlYW5CdWZmZXIoc291bmQuX25vZGUpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikgfHwgc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnBhdXNlKCk7XG5cbiAgICAgICAgICAgICAgLy8gSWYgdGhpcyBpcyBhIGxpdmUgc3RyZWFtLCBzdG9wIGRvd25sb2FkIG9uY2UgdGhlIGF1ZGlvIGlzIHN0b3BwZWQuXG4gICAgICAgICAgICAgIGlmIChzb3VuZC5fbm9kZS5kdXJhdGlvbiA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgICAgICBzZWxmLl9jbGVhclNvdW5kKHNvdW5kLl9ub2RlKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3N0b3AnLCBzb3VuZC5faWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTXV0ZS91bm11dGUgYSBzaW5nbGUgc291bmQgb3IgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gbXV0ZWQgU2V0IHRvIHRydWUgdG8gbXV0ZSBhbmQgZmFsc2UgdG8gdW5tdXRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgICAgVGhlIHNvdW5kIElEIHRvIHVwZGF0ZSAob21pdCB0byBtdXRlL3VubXV0ZSBhbGwpLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgbXV0ZTogZnVuY3Rpb24obXV0ZWQsIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gbXV0ZSB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdtdXRlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5tdXRlKG11dGVkLCBpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgYXBwbHlpbmcgbXV0ZS91bm11dGUgdG8gYWxsIHNvdW5kcywgdXBkYXRlIHRoZSBncm91cCdzIHZhbHVlLlxuICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBtdXRlZCA9PT0gJ2Jvb2xlYW4nKSB7XG4gICAgICAgICAgc2VsZi5fbXV0ZWQgPSBtdXRlZDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc2VsZi5fbXV0ZWQ7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgbXV0ZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIHNvdW5kLl9tdXRlZCA9IG11dGVkO1xuXG4gICAgICAgICAgLy8gQ2FuY2VsIGFjdGl2ZSBmYWRlIGFuZCBzZXQgdGhlIHZvbHVtZSB0byB0aGUgZW5kIHZhbHVlLlxuICAgICAgICAgIGlmIChzb3VuZC5faW50ZXJ2YWwpIHtcbiAgICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKG11dGVkID8gMCA6IHNvdW5kLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgIH0gZWxzZSBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLm11dGVkID0gSG93bGVyLl9tdXRlZCA/IHRydWUgOiBtdXRlZDtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdtdXRlJywgc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgdm9sdW1lIG9mIHRoaXMgc291bmQgb3Igb2YgdGhlIEhvd2wgZ3JvdXAuIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGx5IHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICAgKiAgIHZvbHVtZSgpIC0+IFJldHVybnMgdGhlIGdyb3VwJ3Mgdm9sdW1lIHZhbHVlLlxuICAgICAqICAgdm9sdW1lKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGN1cnJlbnQgdm9sdW1lLlxuICAgICAqICAgdm9sdW1lKHZvbCkgLT4gU2V0cyB0aGUgdm9sdW1lIG9mIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqICAgdm9sdW1lKHZvbCwgaWQpIC0+IFNldHMgdGhlIHZvbHVtZSBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9IFJldHVybnMgc2VsZiBvciBjdXJyZW50IHZvbHVtZS5cbiAgICAgKi9cbiAgICB2b2x1bWU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgdm9sLCBpZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFJldHVybiB0aGUgdmFsdWUgb2YgdGhlIGdyb3Vwcycgdm9sdW1lLlxuICAgICAgICByZXR1cm4gc2VsZi5fdm9sdW1lO1xuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSB8fCBhcmdzLmxlbmd0aCA9PT0gMiAmJiB0eXBlb2YgYXJnc1sxXSA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgLy8gRmlyc3QgY2hlY2sgaWYgdGhpcyBpcyBhbiBJRCwgYW5kIGlmIG5vdCwgYXNzdW1lIGl0IGlzIGEgbmV3IHZvbHVtZS5cbiAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKCk7XG4gICAgICAgIHZhciBpbmRleCA9IGlkcy5pbmRleE9mKGFyZ3NbMF0pO1xuICAgICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1swXSwgMTApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZvbCA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPj0gMikge1xuICAgICAgICB2b2wgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gVXBkYXRlIHRoZSB2b2x1bWUgb3IgcmV0dXJuIHRoZSBjdXJyZW50IHZvbHVtZS5cbiAgICAgIHZhciBzb3VuZDtcbiAgICAgIGlmICh0eXBlb2Ygdm9sICE9PSAndW5kZWZpbmVkJyAmJiB2b2wgPj0gMCAmJiB2b2wgPD0gMSkge1xuICAgICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSB2b2x1bWUgd2hlbiBjYXBhYmxlLlxuICAgICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICAgIGV2ZW50OiAndm9sdW1lJyxcbiAgICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIHNlbGYudm9sdW1lLmFwcGx5KHNlbGYsIGFyZ3MpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuXG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3VwIHZvbHVtZS5cbiAgICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBzZWxmLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBVcGRhdGUgb25lIG9yIGFsbCB2b2x1bWVzLlxuICAgICAgICBpZCA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPGlkLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZFtpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSB2b2w7XG5cbiAgICAgICAgICAgIC8vIFN0b3AgY3VycmVudGx5IHJ1bm5pbmcgZmFkZXMuXG4gICAgICAgICAgICBpZiAoIWFyZ3NbMl0pIHtcbiAgICAgICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRbaV0pO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgIXNvdW5kLl9tdXRlZCkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbXV0ZWQpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUudm9sdW1lID0gdm9sICogSG93bGVyLnZvbHVtZSgpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCd2b2x1bWUnLCBzb3VuZC5faWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQgPSBpZCA/IHNlbGYuX3NvdW5kQnlJZChpZCkgOiBzZWxmLl9zb3VuZHNbMF07XG4gICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl92b2x1bWUgOiAwO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRmFkZSBhIGN1cnJlbnRseSBwbGF5aW5nIHNvdW5kIGJldHdlZW4gdHdvIHZvbHVtZXMgKGlmIG5vIGlkIGlzIHBhc3NlZCwgYWxsIHNvdW5kcyB3aWxsIGZhZGUpLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gZnJvbSBUaGUgdmFsdWUgdG8gZmFkZSBmcm9tICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHRvICAgVGhlIHZvbHVtZSB0byBmYWRlIHRvICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGxlbiAgVGltZSBpbiBtaWxsaXNlY29uZHMgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgVGhlIHNvdW5kIGlkIChvbWl0IHRvIGZhZGUgYWxsIHNvdW5kcykuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBmYWRlOiBmdW5jdGlvbihmcm9tLCB0bywgbGVuLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGZhZGUgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ2ZhZGUnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLmZhZGUoZnJvbSwgdG8sIGxlbiwgaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgdG8vZnJvbS9sZW4gdmFsdWVzIGFyZSBudW1iZXJzLlxuICAgICAgZnJvbSA9IE1hdGgubWluKE1hdGgubWF4KDAsIHBhcnNlRmxvYXQoZnJvbSkpLCAxKTtcbiAgICAgIHRvID0gTWF0aC5taW4oTWF0aC5tYXgoMCwgcGFyc2VGbG9hdCh0bykpLCAxKTtcbiAgICAgIGxlbiA9IHBhcnNlRmxvYXQobGVuKTtcblxuICAgICAgLy8gU2V0IHRoZSB2b2x1bWUgdG8gdGhlIHN0YXJ0IHBvc2l0aW9uLlxuICAgICAgc2VsZi52b2x1bWUoZnJvbSwgaWQpO1xuXG4gICAgICAvLyBGYWRlIHRoZSB2b2x1bWUgb2Ygb25lIG9yIGFsbCBzb3VuZHMuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICAvLyBDcmVhdGUgYSBsaW5lYXIgZmFkZSBvciBmYWxsIGJhY2sgdG8gdGltZW91dHMgd2l0aCBIVE1MNSBBdWRpby5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgLy8gU3RvcCB0aGUgcHJldmlvdXMgZmFkZSBpZiBubyBzcHJpdGUgaXMgYmVpbmcgdXNlZCAob3RoZXJ3aXNlLCB2b2x1bWUgaGFuZGxlcyB0aGlzKS5cbiAgICAgICAgICBpZiAoIWlkKSB7XG4gICAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZHNbaV0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIElmIHdlIGFyZSB1c2luZyBXZWIgQXVkaW8sIGxldCB0aGUgbmF0aXZlIG1ldGhvZHMgZG8gdGhlIGFjdHVhbCBmYWRlLlxuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiAhc291bmQuX211dGVkKSB7XG4gICAgICAgICAgICB2YXIgY3VycmVudFRpbWUgPSBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICAgICAgdmFyIGVuZCA9IGN1cnJlbnRUaW1lICsgKGxlbiAvIDEwMDApO1xuICAgICAgICAgICAgc291bmQuX3ZvbHVtZSA9IGZyb207XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKGZyb20sIGN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodG8sIGVuZCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fc3RhcnRGYWRlSW50ZXJ2YWwoc291bmQsIGZyb20sIHRvLCBsZW4sIGlkc1tpXSwgdHlwZW9mIGlkID09PSAndW5kZWZpbmVkJyk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFN0YXJ0cyB0aGUgaW50ZXJuYWwgaW50ZXJ2YWwgdG8gZmFkZSBhIHNvdW5kLlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gc291bmQgUmVmZXJlbmNlIHRvIHNvdW5kIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBmcm9tIFRoZSB2YWx1ZSB0byBmYWRlIGZyb20gKDAuMCB0byAxLjApLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gdG8gICBUaGUgdm9sdW1lIHRvIGZhZGUgdG8gKDAuMCB0byAxLjApLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gbGVuICBUaW1lIGluIG1pbGxpc2Vjb25kcyB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgICBUaGUgc291bmQgaWQgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBpc0dyb3VwICAgSWYgdHJ1ZSwgc2V0IHRoZSB2b2x1bWUgb24gdGhlIGdyb3VwLlxuICAgICAqL1xuICAgIF9zdGFydEZhZGVJbnRlcnZhbDogZnVuY3Rpb24oc291bmQsIGZyb20sIHRvLCBsZW4sIGlkLCBpc0dyb3VwKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgdm9sID0gZnJvbTtcbiAgICAgIHZhciBkaWZmID0gdG8gLSBmcm9tO1xuICAgICAgdmFyIHN0ZXBzID0gTWF0aC5hYnMoZGlmZiAvIDAuMDEpO1xuICAgICAgdmFyIHN0ZXBMZW4gPSBNYXRoLm1heCg0LCAoc3RlcHMgPiAwKSA/IGxlbiAvIHN0ZXBzIDogbGVuKTtcbiAgICAgIHZhciBsYXN0VGljayA9IERhdGUubm93KCk7XG5cbiAgICAgIC8vIFN0b3JlIHRoZSB2YWx1ZSBiZWluZyBmYWRlZCB0by5cbiAgICAgIHNvdW5kLl9mYWRlVG8gPSB0bztcblxuICAgICAgLy8gVXBkYXRlIHRoZSB2b2x1bWUgdmFsdWUgb24gZWFjaCBpbnRlcnZhbCB0aWNrLlxuICAgICAgc291bmQuX2ludGVydmFsID0gc2V0SW50ZXJ2YWwoZnVuY3Rpb24oKSB7XG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIGJhc2VkIG9uIHRoZSB0aW1lIHNpbmNlIHRoZSBsYXN0IHRpY2suXG4gICAgICAgIHZhciB0aWNrID0gKERhdGUubm93KCkgLSBsYXN0VGljaykgLyBsZW47XG4gICAgICAgIGxhc3RUaWNrID0gRGF0ZS5ub3coKTtcbiAgICAgICAgdm9sICs9IGRpZmYgKiB0aWNrO1xuXG4gICAgICAgIC8vIFJvdW5kIHRvIHdpdGhpbiAyIGRlY2ltYWwgcG9pbnRzLlxuICAgICAgICB2b2wgPSBNYXRoLnJvdW5kKHZvbCAqIDEwMCkgLyAxMDA7XG5cbiAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSB2b2x1bWUgaXMgaW4gdGhlIHJpZ2h0IGJvdW5kcy5cbiAgICAgICAgaWYgKGRpZmYgPCAwKSB7XG4gICAgICAgICAgdm9sID0gTWF0aC5tYXgodG8sIHZvbCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdm9sID0gTWF0aC5taW4odG8sIHZvbCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDaGFuZ2UgdGhlIHZvbHVtZS5cbiAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgc291bmQuX3ZvbHVtZSA9IHZvbDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZWxmLnZvbHVtZSh2b2wsIHNvdW5kLl9pZCwgdHJ1ZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3VwJ3Mgdm9sdW1lLlxuICAgICAgICBpZiAoaXNHcm91cCkge1xuICAgICAgICAgIHNlbGYuX3ZvbHVtZSA9IHZvbDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFdoZW4gdGhlIGZhZGUgaXMgY29tcGxldGUsIHN0b3AgaXQgYW5kIGZpcmUgZXZlbnQuXG4gICAgICAgIGlmICgodG8gPCBmcm9tICYmIHZvbCA8PSB0bykgfHwgKHRvID4gZnJvbSAmJiB2b2wgPj0gdG8pKSB7XG4gICAgICAgICAgY2xlYXJJbnRlcnZhbChzb3VuZC5faW50ZXJ2YWwpO1xuICAgICAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IG51bGw7XG4gICAgICAgICAgc291bmQuX2ZhZGVUbyA9IG51bGw7XG4gICAgICAgICAgc2VsZi52b2x1bWUodG8sIHNvdW5kLl9pZCk7XG4gICAgICAgICAgc2VsZi5fZW1pdCgnZmFkZScsIHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH0sIHN0ZXBMZW4pO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBJbnRlcm5hbCBtZXRob2QgdGhhdCBzdG9wcyB0aGUgY3VycmVudGx5IHBsYXlpbmcgZmFkZSB3aGVuXG4gICAgICogYSBuZXcgZmFkZSBzdGFydHMsIHZvbHVtZSBpcyBjaGFuZ2VkIG9yIHRoZSBzb3VuZCBpcyBzdG9wcGVkLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX3N0b3BGYWRlOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcblxuICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9pbnRlcnZhbCkge1xuICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcyhIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNsZWFySW50ZXJ2YWwoc291bmQuX2ludGVydmFsKTtcbiAgICAgICAgc291bmQuX2ludGVydmFsID0gbnVsbDtcbiAgICAgICAgc2VsZi52b2x1bWUoc291bmQuX2ZhZGVUbywgaWQpO1xuICAgICAgICBzb3VuZC5fZmFkZVRvID0gbnVsbDtcbiAgICAgICAgc2VsZi5fZW1pdCgnZmFkZScsIGlkKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIGxvb3AgcGFyYW1ldGVyIG9uIGEgc291bmQuIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGx5IHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICAgKiAgIGxvb3AoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIGxvb3AgdmFsdWUuXG4gICAgICogICBsb29wKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGxvb3AgdmFsdWUuXG4gICAgICogICBsb29wKGxvb3ApIC0+IFNldHMgdGhlIGxvb3AgdmFsdWUgZm9yIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqICAgbG9vcChsb29wLCBpZCkgLT4gU2V0cyB0aGUgbG9vcCB2YWx1ZSBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9Cb29sZWFufSBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCBsb29wIHZhbHVlLlxuICAgICAqL1xuICAgIGxvb3A6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgbG9vcCwgaWQsIHNvdW5kO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBmb3IgbG9vcCBhbmQgaWQuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gUmV0dXJuIHRoZSBncm91J3MgbG9vcCB2YWx1ZS5cbiAgICAgICAgcmV0dXJuIHNlbGYuX2xvb3A7XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIGlmICh0eXBlb2YgYXJnc1swXSA9PT0gJ2Jvb2xlYW4nKSB7XG4gICAgICAgICAgbG9vcCA9IGFyZ3NbMF07XG4gICAgICAgICAgc2VsZi5fbG9vcCA9IGxvb3A7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gUmV0dXJuIHRoaXMgc291bmQncyBsb29wIHZhbHVlLlxuICAgICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKHBhcnNlSW50KGFyZ3NbMF0sIDEwKSk7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX2xvb3AgOiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICBsb29wID0gYXJnc1swXTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIGxvb3BlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgc291bmQuX2xvb3AgPSBsb29wO1xuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wID0gbG9vcDtcbiAgICAgICAgICAgIGlmIChsb29wKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wU3RhcnQgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3BFbmQgPSBzb3VuZC5fc3RvcDtcblxuICAgICAgICAgICAgICAvLyBJZiBwbGF5aW5nLCByZXN0YXJ0IHBsYXliYWNrIHRvIGVuc3VyZSBsb29waW5nIHVwZGF0ZXMuXG4gICAgICAgICAgICAgIGlmIChzZWxmLnBsYXlpbmcoaWRzW2ldKSkge1xuICAgICAgICAgICAgICAgIHNlbGYucGF1c2UoaWRzW2ldLCB0cnVlKTtcbiAgICAgICAgICAgICAgICBzZWxmLnBsYXkoaWRzW2ldLCB0cnVlKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgcGxheWJhY2sgcmF0ZSBvZiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICByYXRlKCkgLT4gUmV0dXJucyB0aGUgZmlyc3Qgc291bmQgbm9kZSdzIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKiAgIHJhdGUoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgY3VycmVudCBwbGF5YmFjayByYXRlLlxuICAgICAqICAgcmF0ZShyYXRlKSAtPiBTZXRzIHRoZSBwbGF5YmFjayByYXRlIG9mIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqICAgcmF0ZShyYXRlLCBpZCkgLT4gU2V0cyB0aGUgcGxheWJhY2sgcmF0ZSBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9IFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBwbGF5YmFjayByYXRlLlxuICAgICAqL1xuICAgIHJhdGU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgcmF0ZSwgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBXZSB3aWxsIHNpbXBseSByZXR1cm4gdGhlIGN1cnJlbnQgcmF0ZSBvZiB0aGUgZmlyc3Qgbm9kZS5cbiAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbMF0uX2lkO1xuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICAvLyBGaXJzdCBjaGVjayBpZiB0aGlzIGlzIGFuIElELCBhbmQgaWYgbm90LCBhc3N1bWUgaXQgaXMgYSBuZXcgcmF0ZSB2YWx1ZS5cbiAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKCk7XG4gICAgICAgIHZhciBpbmRleCA9IGlkcy5pbmRleE9mKGFyZ3NbMF0pO1xuICAgICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1swXSwgMTApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJhdGUgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAyKSB7XG4gICAgICAgIHJhdGUgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gVXBkYXRlIHRoZSBwbGF5YmFjayByYXRlIG9yIHJldHVybiB0aGUgY3VycmVudCB2YWx1ZS5cbiAgICAgIHZhciBzb3VuZDtcbiAgICAgIGlmICh0eXBlb2YgcmF0ZSA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2UgcGxheWJhY2sgcmF0ZSB3aGVuIGNhcGFibGUuXG4gICAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICAgIGV2ZW50OiAncmF0ZScsXG4gICAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBzZWxmLnJhdGUuYXBwbHkoc2VsZiwgYXJncyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG5cbiAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCB0aGUgZ3JvdXAgcmF0ZS5cbiAgICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBzZWxmLl9yYXRlID0gcmF0ZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFVwZGF0ZSBvbmUgb3IgYWxsIHZvbHVtZXMuXG4gICAgICAgIGlkID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgICBmb3IgKHZhciBpPTA7IGk8aWQubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkW2ldKTtcblxuICAgICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgICAgLy8gS2VlcCB0cmFjayBvZiBvdXIgcG9zaXRpb24gd2hlbiB0aGUgcmF0ZSBjaGFuZ2VkIGFuZCB1cGRhdGUgdGhlIHBsYXliYWNrXG4gICAgICAgICAgICAvLyBzdGFydCBwb3NpdGlvbiBzbyB3ZSBjYW4gcHJvcGVybHkgYWRqdXN0IHRoZSBzZWVrIHBvc2l0aW9uIGZvciB0aW1lIGVsYXBzZWQuXG4gICAgICAgICAgICBpZiAoc2VsZi5wbGF5aW5nKGlkW2ldKSkge1xuICAgICAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSBzZWxmLnNlZWsoaWRbaV0pO1xuICAgICAgICAgICAgICBzb3VuZC5fcGxheVN0YXJ0ID0gc2VsZi5fd2ViQXVkaW8gPyBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lIDogc291bmQuX3BsYXlTdGFydDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHNvdW5kLl9yYXRlID0gcmF0ZTtcblxuICAgICAgICAgICAgLy8gQ2hhbmdlIHRoZSBwbGF5YmFjayByYXRlLlxuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UucGxheWJhY2tSYXRlLnNldFZhbHVlQXRUaW1lKHJhdGUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5wbGF5YmFja1JhdGUgPSByYXRlO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBSZXNldCB0aGUgdGltZXJzLlxuICAgICAgICAgICAgdmFyIHNlZWsgPSBzZWxmLnNlZWsoaWRbaV0pO1xuICAgICAgICAgICAgdmFyIGR1cmF0aW9uID0gKChzZWxmLl9zcHJpdGVbc291bmQuX3Nwcml0ZV1bMF0gKyBzZWxmLl9zcHJpdGVbc291bmQuX3Nwcml0ZV1bMV0pIC8gMTAwMCkgLSBzZWVrO1xuICAgICAgICAgICAgdmFyIHRpbWVvdXQgPSAoZHVyYXRpb24gKiAxMDAwKSAvIE1hdGguYWJzKHNvdW5kLl9yYXRlKTtcblxuICAgICAgICAgICAgLy8gU3RhcnQgYSBuZXcgZW5kIHRpbWVyIGlmIHNvdW5kIGlzIGFscmVhZHkgcGxheWluZy5cbiAgICAgICAgICAgIGlmIChzZWxmLl9lbmRUaW1lcnNbaWRbaV1dIHx8ICFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWRbaV0pO1xuICAgICAgICAgICAgICBzZWxmLl9lbmRUaW1lcnNbaWRbaV1dID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3JhdGUnLCBzb3VuZC5faWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fcmF0ZSA6IHNlbGYuX3JhdGU7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBzZWVrIHBvc2l0aW9uIG9mIGEgc291bmQuIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGx5IHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICAgKiAgIHNlZWsoKSAtPiBSZXR1cm5zIHRoZSBmaXJzdCBzb3VuZCBub2RlJ3MgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqICAgc2VlayhpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBjdXJyZW50IHNlZWsgcG9zaXRpb24uXG4gICAgICogICBzZWVrKHNlZWspIC0+IFNldHMgdGhlIHNlZWsgcG9zaXRpb24gb2YgdGhlIGZpcnN0IHNvdW5kIG5vZGUuXG4gICAgICogICBzZWVrKHNlZWssIGlkKSAtPiBTZXRzIHRoZSBzZWVrIHBvc2l0aW9uIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IHNlZWsgcG9zaXRpb24uXG4gICAgICovXG4gICAgc2VlazogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciBzZWVrLCBpZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFdlIHdpbGwgc2ltcGx5IHJldHVybiB0aGUgY3VycmVudCBwb3NpdGlvbiBvZiB0aGUgZmlyc3Qgbm9kZS5cbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kcy5sZW5ndGgpIHtcbiAgICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1swXS5faWQ7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgLy8gRmlyc3QgY2hlY2sgaWYgdGhpcyBpcyBhbiBJRCwgYW5kIGlmIG5vdCwgYXNzdW1lIGl0IGlzIGEgbmV3IHNlZWsgcG9zaXRpb24uXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIGlmIChzZWxmLl9zb3VuZHMubGVuZ3RoKSB7XG4gICAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbMF0uX2lkO1xuICAgICAgICAgIHNlZWsgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAyKSB7XG4gICAgICAgIHNlZWsgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgdGhlcmUgaXMgbm8gSUQsIGJhaWwgb3V0LlxuICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gc2VlayB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAodHlwZW9mIHNlZWsgPT09ICdudW1iZXInICYmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnc2VlaycsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYuc2Vlay5hcHBseShzZWxmLCBhcmdzKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2Ygc2VlayA9PT0gJ251bWJlcicgJiYgc2VlayA+PSAwKSB7XG4gICAgICAgICAgLy8gUGF1c2UgdGhlIHNvdW5kIGFuZCB1cGRhdGUgcG9zaXRpb24gZm9yIHJlc3RhcnRpbmcgcGxheWJhY2suXG4gICAgICAgICAgdmFyIHBsYXlpbmcgPSBzZWxmLnBsYXlpbmcoaWQpO1xuICAgICAgICAgIGlmIChwbGF5aW5nKSB7XG4gICAgICAgICAgICBzZWxmLnBhdXNlKGlkLCB0cnVlKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBNb3ZlIHRoZSBwb3NpdGlvbiBvZiB0aGUgdHJhY2sgYW5kIGNhbmNlbCB0aW1lci5cbiAgICAgICAgICBzb3VuZC5fc2VlayA9IHNlZWs7XG4gICAgICAgICAgc291bmQuX2VuZGVkID0gZmFsc2U7XG4gICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZCk7XG5cbiAgICAgICAgICAvLyBVcGRhdGUgdGhlIHNlZWsgcG9zaXRpb24gZm9yIEhUTUw1IEF1ZGlvLlxuICAgICAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgIWlzTmFOKHNvdW5kLl9ub2RlLmR1cmF0aW9uKSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUuY3VycmVudFRpbWUgPSBzZWVrO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIFNlZWsgYW5kIGVtaXQgd2hlbiByZWFkeS5cbiAgICAgICAgICB2YXIgc2Vla0FuZEVtaXQgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIC8vIFJlc3RhcnQgdGhlIHBsYXliYWNrIGlmIHRoZSBzb3VuZCB3YXMgcGxheWluZy5cbiAgICAgICAgICAgIGlmIChwbGF5aW5nKSB7XG4gICAgICAgICAgICAgIHNlbGYucGxheShpZCwgdHJ1ZSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3NlZWsnLCBpZCk7XG4gICAgICAgICAgfTtcblxuICAgICAgICAgIC8vIFdhaXQgZm9yIHRoZSBwbGF5IGxvY2sgdG8gYmUgdW5zZXQgYmVmb3JlIGVtaXR0aW5nIChIVE1MNSBBdWRpbykuXG4gICAgICAgICAgaWYgKHBsYXlpbmcgJiYgIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICB2YXIgZW1pdFNlZWsgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgaWYgKCFzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgICAgICAgIHNlZWtBbmRFbWl0KCk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc2V0VGltZW91dChlbWl0U2VlaywgMCk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICBzZXRUaW1lb3V0KGVtaXRTZWVrLCAwKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc2Vla0FuZEVtaXQoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICB2YXIgcmVhbFRpbWUgPSBzZWxmLnBsYXlpbmcoaWQpID8gSG93bGVyLmN0eC5jdXJyZW50VGltZSAtIHNvdW5kLl9wbGF5U3RhcnQgOiAwO1xuICAgICAgICAgICAgdmFyIHJhdGVTZWVrID0gc291bmQuX3JhdGVTZWVrID8gc291bmQuX3JhdGVTZWVrIC0gc291bmQuX3NlZWsgOiAwO1xuICAgICAgICAgICAgcmV0dXJuIHNvdW5kLl9zZWVrICsgKHJhdGVTZWVrICsgcmVhbFRpbWUgKiBNYXRoLmFicyhzb3VuZC5fcmF0ZSkpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICByZXR1cm4gc291bmQuX25vZGUuY3VycmVudFRpbWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDaGVjayBpZiBhIHNwZWNpZmljIHNvdW5kIGlzIGN1cnJlbnRseSBwbGF5aW5nIG9yIG5vdCAoaWYgaWQgaXMgcHJvdmlkZWQpLCBvciBjaGVjayBpZiBhdCBsZWFzdCBvbmUgb2YgdGhlIHNvdW5kcyBpbiB0aGUgZ3JvdXAgaXMgcGxheWluZyBvciBub3QuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgaWQgVGhlIHNvdW5kIGlkIHRvIGNoZWNrLiBJZiBub25lIGlzIHBhc3NlZCwgdGhlIHdob2xlIHNvdW5kIGdyb3VwIGlzIGNoZWNrZWQuXG4gICAgICogQHJldHVybiB7Qm9vbGVhbn0gVHJ1ZSBpZiBwbGF5aW5nIGFuZCBmYWxzZSBpZiBub3QuXG4gICAgICovXG4gICAgcGxheWluZzogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gQ2hlY2sgdGhlIHBhc3NlZCBzb3VuZCBJRCAoaWYgYW55KS5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICdudW1iZXInKSB7XG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICAgIHJldHVybiBzb3VuZCA/ICFzb3VuZC5fcGF1c2VkIDogZmFsc2U7XG4gICAgICB9XG5cbiAgICAgIC8vIE90aGVyd2lzZSwgbG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIGNoZWNrIGlmIGFueSBhcmUgcGxheWluZy5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKCFzZWxmLl9zb3VuZHNbaV0uX3BhdXNlZCkge1xuICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0IHRoZSBkdXJhdGlvbiBvZiB0aGlzIHNvdW5kLiBQYXNzaW5nIGEgc291bmQgaWQgd2lsbCByZXR1cm4gdGhlIHNwcml0ZSBkdXJhdGlvbi5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBpZCB0byBjaGVjay4gSWYgbm9uZSBpcyBwYXNzZWQsIHJldHVybiBmdWxsIHNvdXJjZSBkdXJhdGlvbi5cbiAgICAgKiBAcmV0dXJuIHtOdW1iZXJ9IEF1ZGlvIGR1cmF0aW9uIGluIHNlY29uZHMuXG4gICAgICovXG4gICAgZHVyYXRpb246IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZHVyYXRpb24gPSBzZWxmLl9kdXJhdGlvbjtcblxuICAgICAgLy8gSWYgd2UgcGFzcyBhbiBJRCwgZ2V0IHRoZSBzb3VuZCBhbmQgcmV0dXJuIHRoZSBzcHJpdGUgbGVuZ3RoLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBkdXJhdGlvbiA9IHNlbGYuX3Nwcml0ZVtzb3VuZC5fc3ByaXRlXVsxXSAvIDEwMDA7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBkdXJhdGlvbjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJucyB0aGUgY3VycmVudCBsb2FkZWQgc3RhdGUgb2YgdGhpcyBIb3dsLlxuICAgICAqIEByZXR1cm4ge1N0cmluZ30gJ3VubG9hZGVkJywgJ2xvYWRpbmcnLCAnbG9hZGVkJ1xuICAgICAqL1xuICAgIHN0YXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHJldHVybiB0aGlzLl9zdGF0ZTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogVW5sb2FkIGFuZCBkZXN0cm95IHRoZSBjdXJyZW50IEhvd2wgb2JqZWN0LlxuICAgICAqIFRoaXMgd2lsbCBpbW1lZGlhdGVseSBzdG9wIGFsbCBzb3VuZCBpbnN0YW5jZXMgYXR0YWNoZWQgdG8gdGhpcyBncm91cC5cbiAgICAgKi9cbiAgICB1bmxvYWQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTdG9wIHBsYXlpbmcgYW55IGFjdGl2ZSBzb3VuZHMuXG4gICAgICB2YXIgc291bmRzID0gc2VsZi5fc291bmRzO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPHNvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBTdG9wIHRoZSBzb3VuZCBpZiBpdCBpcyBjdXJyZW50bHkgcGxheWluZy5cbiAgICAgICAgaWYgKCFzb3VuZHNbaV0uX3BhdXNlZCkge1xuICAgICAgICAgIHNlbGYuc3RvcChzb3VuZHNbaV0uX2lkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFJlbW92ZSB0aGUgc291cmNlIG9yIGRpc2Nvbm5lY3QuXG4gICAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAvLyBTZXQgdGhlIHNvdXJjZSB0byAwLXNlY29uZCBzaWxlbmNlIHRvIHN0b3AgYW55IGRvd25sb2FkaW5nIChleGNlcHQgaW4gSUUpLlxuICAgICAgICAgIHNlbGYuX2NsZWFyU291bmQoc291bmRzW2ldLl9ub2RlKTtcblxuICAgICAgICAgIC8vIFJlbW92ZSBhbnkgZXZlbnQgbGlzdGVuZXJzLlxuICAgICAgICAgIHNvdW5kc1tpXS5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlcnJvcicsIHNvdW5kc1tpXS5fZXJyb3JGbiwgZmFsc2UpO1xuICAgICAgICAgIHNvdW5kc1tpXS5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBzb3VuZHNbaV0uX2xvYWRGbiwgZmFsc2UpO1xuICAgICAgICAgIHNvdW5kc1tpXS5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNvdW5kc1tpXS5fZW5kRm4sIGZhbHNlKTtcblxuICAgICAgICAgIC8vIFJlbGVhc2UgdGhlIEF1ZGlvIG9iamVjdCBiYWNrIHRvIHRoZSBwb29sLlxuICAgICAgICAgIEhvd2xlci5fcmVsZWFzZUh0bWw1QXVkaW8oc291bmRzW2ldLl9ub2RlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEVtcHR5IG91dCBhbGwgb2YgdGhlIG5vZGVzLlxuICAgICAgICBkZWxldGUgc291bmRzW2ldLl9ub2RlO1xuXG4gICAgICAgIC8vIE1ha2Ugc3VyZSBhbGwgdGltZXJzIGFyZSBjbGVhcmVkIG91dC5cbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZHNbaV0uX2lkKTtcbiAgICAgIH1cblxuICAgICAgLy8gUmVtb3ZlIHRoZSByZWZlcmVuY2VzIGluIHRoZSBnbG9iYWwgSG93bGVyIG9iamVjdC5cbiAgICAgIHZhciBpbmRleCA9IEhvd2xlci5faG93bHMuaW5kZXhPZihzZWxmKTtcbiAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgIEhvd2xlci5faG93bHMuc3BsaWNlKGluZGV4LCAxKTtcbiAgICAgIH1cblxuICAgICAgLy8gRGVsZXRlIHRoaXMgc291bmQgZnJvbSB0aGUgY2FjaGUgKGlmIG5vIG90aGVyIEhvd2wgaXMgdXNpbmcgaXQpLlxuICAgICAgdmFyIHJlbUNhY2hlID0gdHJ1ZTtcbiAgICAgIGZvciAoaT0wOyBpPEhvd2xlci5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKEhvd2xlci5faG93bHNbaV0uX3NyYyA9PT0gc2VsZi5fc3JjIHx8IHNlbGYuX3NyYy5pbmRleE9mKEhvd2xlci5faG93bHNbaV0uX3NyYykgPj0gMCkge1xuICAgICAgICAgIHJlbUNhY2hlID0gZmFsc2U7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKGNhY2hlICYmIHJlbUNhY2hlKSB7XG4gICAgICAgIGRlbGV0ZSBjYWNoZVtzZWxmLl9zcmNdO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciBnbG9iYWwgZXJyb3JzLlxuICAgICAgSG93bGVyLm5vQXVkaW8gPSBmYWxzZTtcblxuICAgICAgLy8gQ2xlYXIgb3V0IGBzZWxmYC5cbiAgICAgIHNlbGYuX3N0YXRlID0gJ3VubG9hZGVkJztcbiAgICAgIHNlbGYuX3NvdW5kcyA9IFtdO1xuICAgICAgc2VsZiA9IG51bGw7XG5cbiAgICAgIHJldHVybiBudWxsO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMaXN0ZW4gdG8gYSBjdXN0b20gZXZlbnQuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSAgIGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7RnVuY3Rpb259IGZuICAgIExpc3RlbmVyIHRvIGNhbGwuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgIGlkICAgIChvcHRpb25hbCkgT25seSBsaXN0ZW4gdG8gZXZlbnRzIGZvciB0aGlzIHNvdW5kLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBvbmNlICAoSU5URVJOQUwpIE1hcmtzIGV2ZW50IHRvIGZpcmUgb25seSBvbmNlLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgb246IGZ1bmN0aW9uKGV2ZW50LCBmbiwgaWQsIG9uY2UpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBldmVudHMgPSBzZWxmWydfb24nICsgZXZlbnRdO1xuXG4gICAgICBpZiAodHlwZW9mIGZuID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKG9uY2UgPyB7aWQ6IGlkLCBmbjogZm4sIG9uY2U6IG9uY2V9IDoge2lkOiBpZCwgZm46IGZufSk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZW1vdmUgYSBjdXN0b20gZXZlbnQuIENhbGwgd2l0aG91dCBwYXJhbWV0ZXJzIHRvIHJlbW92ZSBhbGwgZXZlbnRzLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gICBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBmbiAgICBMaXN0ZW5lciB0byByZW1vdmUuIExlYXZlIGVtcHR5IHRvIHJlbW92ZSBhbGwuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgIGlkICAgIChvcHRpb25hbCkgT25seSByZW1vdmUgZXZlbnRzIGZvciB0aGlzIHNvdW5kLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgb2ZmOiBmdW5jdGlvbihldmVudCwgZm4sIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZXZlbnRzID0gc2VsZlsnX29uJyArIGV2ZW50XTtcbiAgICAgIHZhciBpID0gMDtcblxuICAgICAgLy8gQWxsb3cgcGFzc2luZyBqdXN0IGFuIGV2ZW50IGFuZCBJRC5cbiAgICAgIGlmICh0eXBlb2YgZm4gPT09ICdudW1iZXInKSB7XG4gICAgICAgIGlkID0gZm47XG4gICAgICAgIGZuID0gbnVsbDtcbiAgICAgIH1cblxuICAgICAgaWYgKGZuIHx8IGlkKSB7XG4gICAgICAgIC8vIExvb3AgdGhyb3VnaCBldmVudCBzdG9yZSBhbmQgcmVtb3ZlIHRoZSBwYXNzZWQgZnVuY3Rpb24uXG4gICAgICAgIGZvciAoaT0wOyBpPGV2ZW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIHZhciBpc0lkID0gKGlkID09PSBldmVudHNbaV0uaWQpO1xuICAgICAgICAgIGlmIChmbiA9PT0gZXZlbnRzW2ldLmZuICYmIGlzSWQgfHwgIWZuICYmIGlzSWQpIHtcbiAgICAgICAgICAgIGV2ZW50cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZXZlbnQpIHtcbiAgICAgICAgLy8gQ2xlYXIgb3V0IGFsbCBldmVudHMgb2YgdGhpcyB0eXBlLlxuICAgICAgICBzZWxmWydfb24nICsgZXZlbnRdID0gW107XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBDbGVhciBvdXQgYWxsIGV2ZW50cyBvZiBldmVyeSB0eXBlLlxuICAgICAgICB2YXIga2V5cyA9IE9iamVjdC5rZXlzKHNlbGYpO1xuICAgICAgICBmb3IgKGk9MDsgaTxrZXlzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgaWYgKChrZXlzW2ldLmluZGV4T2YoJ19vbicpID09PSAwKSAmJiBBcnJheS5pc0FycmF5KHNlbGZba2V5c1tpXV0pKSB7XG4gICAgICAgICAgICBzZWxmW2tleXNbaV1dID0gW107XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMaXN0ZW4gdG8gYSBjdXN0b20gZXZlbnQgYW5kIHJlbW92ZSBpdCBvbmNlIGZpcmVkLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gICBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBmbiAgICBMaXN0ZW5lciB0byBjYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgbGlzdGVuIHRvIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9uY2U6IGZ1bmN0aW9uKGV2ZW50LCBmbiwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU2V0dXAgdGhlIGV2ZW50IGxpc3RlbmVyLlxuICAgICAgc2VsZi5vbihldmVudCwgZm4sIGlkLCAxKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEVtaXQgYWxsIGV2ZW50cyBvZiBhIHNwZWNpZmljIHR5cGUgYW5kIHBhc3MgdGhlIHNvdW5kIGlkLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgIFNvdW5kIElELlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gbXNnICAgTWVzc2FnZSB0byBnbyB3aXRoIGV2ZW50LlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2VtaXQ6IGZ1bmN0aW9uKGV2ZW50LCBpZCwgbXNnKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZXZlbnRzID0gc2VsZlsnX29uJyArIGV2ZW50XTtcblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGV2ZW50IHN0b3JlIGFuZCBmaXJlIGFsbCBmdW5jdGlvbnMuXG4gICAgICBmb3IgKHZhciBpPWV2ZW50cy5sZW5ndGgtMTsgaT49MDsgaS0tKSB7XG4gICAgICAgIC8vIE9ubHkgZmlyZSB0aGUgbGlzdGVuZXIgaWYgdGhlIGNvcnJlY3QgSUQgaXMgdXNlZC5cbiAgICAgICAgaWYgKCFldmVudHNbaV0uaWQgfHwgZXZlbnRzW2ldLmlkID09PSBpZCB8fCBldmVudCA9PT0gJ2xvYWQnKSB7XG4gICAgICAgICAgc2V0VGltZW91dChmdW5jdGlvbihmbikge1xuICAgICAgICAgICAgZm4uY2FsbCh0aGlzLCBpZCwgbXNnKTtcbiAgICAgICAgICB9LmJpbmQoc2VsZiwgZXZlbnRzW2ldLmZuKSwgMCk7XG5cbiAgICAgICAgICAvLyBJZiB0aGlzIGV2ZW50IHdhcyBzZXR1cCB3aXRoIGBvbmNlYCwgcmVtb3ZlIGl0LlxuICAgICAgICAgIGlmIChldmVudHNbaV0ub25jZSkge1xuICAgICAgICAgICAgc2VsZi5vZmYoZXZlbnQsIGV2ZW50c1tpXS5mbiwgZXZlbnRzW2ldLmlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gUGFzcyB0aGUgZXZlbnQgdHlwZSBpbnRvIGxvYWQgcXVldWUgc28gdGhhdCBpdCBjYW4gY29udGludWUgc3RlcHBpbmcuXG4gICAgICBzZWxmLl9sb2FkUXVldWUoZXZlbnQpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUXVldWUgb2YgYWN0aW9ucyBpbml0aWF0ZWQgYmVmb3JlIHRoZSBzb3VuZCBoYXMgbG9hZGVkLlxuICAgICAqIFRoZXNlIHdpbGwgYmUgY2FsbGVkIGluIHNlcXVlbmNlLCB3aXRoIHRoZSBuZXh0IG9ubHkgZmlyaW5nXG4gICAgICogYWZ0ZXIgdGhlIHByZXZpb3VzIGhhcyBmaW5pc2hlZCBleGVjdXRpbmcgKGV2ZW4gaWYgYXN5bmMgbGlrZSBwbGF5KS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9sb2FkUXVldWU6IGZ1bmN0aW9uKGV2ZW50KSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmIChzZWxmLl9xdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICAgIHZhciB0YXNrID0gc2VsZi5fcXVldWVbMF07XG5cbiAgICAgICAgLy8gUmVtb3ZlIHRoaXMgdGFzayBpZiBhIG1hdGNoaW5nIGV2ZW50IHdhcyBwYXNzZWQuXG4gICAgICAgIGlmICh0YXNrLmV2ZW50ID09PSBldmVudCkge1xuICAgICAgICAgIHNlbGYuX3F1ZXVlLnNoaWZ0KCk7XG4gICAgICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSdW4gdGhlIHRhc2sgaWYgbm8gZXZlbnQgdHlwZSBpcyBwYXNzZWQuXG4gICAgICAgIGlmICghZXZlbnQpIHtcbiAgICAgICAgICB0YXNrLmFjdGlvbigpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBGaXJlZCB3aGVuIHBsYXliYWNrIGVuZHMgYXQgdGhlIGVuZCBvZiB0aGUgZHVyYXRpb24uXG4gICAgICogQHBhcmFtICB7U291bmR9IHNvdW5kIFRoZSBzb3VuZCBvYmplY3QgdG8gd29yayB3aXRoLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2VuZGVkOiBmdW5jdGlvbihzb3VuZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHNwcml0ZSA9IHNvdW5kLl9zcHJpdGU7XG5cbiAgICAgIC8vIElmIHdlIGFyZSB1c2luZyBJRSBhbmQgdGhlcmUgd2FzIG5ldHdvcmsgbGF0ZW5jeSB3ZSBtYXkgYmUgY2xpcHBpbmdcbiAgICAgIC8vIGF1ZGlvIGJlZm9yZSBpdCBjb21wbGV0ZXMgcGxheWluZy4gTGV0cyBjaGVjayB0aGUgbm9kZSB0byBtYWtlIHN1cmUgaXRcbiAgICAgIC8vIGJlbGlldmVzIGl0IGhhcyBjb21wbGV0ZWQsIGJlZm9yZSBlbmRpbmcgdGhlIHBsYXliYWNrLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiAhc291bmQuX25vZGUucGF1c2VkICYmICFzb3VuZC5fbm9kZS5lbmRlZCAmJiBzb3VuZC5fbm9kZS5jdXJyZW50VGltZSA8IHNvdW5kLl9zdG9wKSB7XG4gICAgICAgIHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIDEwMCk7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBTaG91bGQgdGhpcyBzb3VuZCBsb29wP1xuICAgICAgdmFyIGxvb3AgPSAhIShzb3VuZC5fbG9vcCB8fCBzZWxmLl9zcHJpdGVbc3ByaXRlXVsyXSk7XG5cbiAgICAgIC8vIEZpcmUgdGhlIGVuZGVkIGV2ZW50LlxuICAgICAgc2VsZi5fZW1pdCgnZW5kJywgc291bmQuX2lkKTtcblxuICAgICAgLy8gUmVzdGFydCB0aGUgcGxheWJhY2sgZm9yIEhUTUw1IEF1ZGlvIGxvb3AuXG4gICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmIGxvb3ApIHtcbiAgICAgICAgc2VsZi5zdG9wKHNvdW5kLl9pZCwgdHJ1ZSkucGxheShzb3VuZC5faWQpO1xuICAgICAgfVxuXG4gICAgICAvLyBSZXN0YXJ0IHRoaXMgdGltZXIgaWYgb24gYSBXZWIgQXVkaW8gbG9vcC5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBsb29wKSB7XG4gICAgICAgIHNlbGYuX2VtaXQoJ3BsYXknLCBzb3VuZC5faWQpO1xuICAgICAgICBzb3VuZC5fc2VlayA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICBzb3VuZC5fcGxheVN0YXJ0ID0gSG93bGVyLmN0eC5jdXJyZW50VGltZTtcblxuICAgICAgICB2YXIgdGltZW91dCA9ICgoc291bmQuX3N0b3AgLSBzb3VuZC5fc3RhcnQpICogMTAwMCkgLyBNYXRoLmFicyhzb3VuZC5fcmF0ZSk7XG4gICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICB9XG5cbiAgICAgIC8vIE1hcmsgdGhlIG5vZGUgYXMgcGF1c2VkLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmICFsb29wKSB7XG4gICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgICBzb3VuZC5fZW5kZWQgPSB0cnVlO1xuICAgICAgICBzb3VuZC5fc2VlayA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKHNvdW5kLl9pZCk7XG5cbiAgICAgICAgLy8gQ2xlYW4gdXAgdGhlIGJ1ZmZlciBzb3VyY2UuXG4gICAgICAgIHNlbGYuX2NsZWFuQnVmZmVyKHNvdW5kLl9ub2RlKTtcblxuICAgICAgICAvLyBBdHRlbXB0IHRvIGF1dG8tc3VzcGVuZCBBdWRpb0NvbnRleHQgaWYgbm8gc291bmRzIGFyZSBzdGlsbCBwbGF5aW5nLlxuICAgICAgICBIb3dsZXIuX2F1dG9TdXNwZW5kKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFdoZW4gdXNpbmcgYSBzcHJpdGUsIGVuZCB0aGUgdHJhY2suXG4gICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmICFsb29wKSB7XG4gICAgICAgIHNlbGYuc3RvcChzb3VuZC5faWQsIHRydWUpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2xlYXIgdGhlIGVuZCB0aW1lciBmb3IgYSBzb3VuZCBwbGF5YmFjay5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBJRC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9jbGVhclRpbWVyOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoc2VsZi5fZW5kVGltZXJzW2lkXSkge1xuICAgICAgICAvLyBDbGVhciB0aGUgdGltZW91dCBvciByZW1vdmUgdGhlIGVuZGVkIGxpc3RlbmVyLlxuICAgICAgICBpZiAodHlwZW9mIHNlbGYuX2VuZFRpbWVyc1tpZF0gIT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fZW5kVGltZXJzW2lkXSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgICAgICBpZiAoc291bmQgJiYgc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kVGltZXJzW2lkXSwgZmFsc2UpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGRlbGV0ZSBzZWxmLl9lbmRUaW1lcnNbaWRdO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJuIHRoZSBzb3VuZCBpZGVudGlmaWVkIGJ5IHRoaXMgSUQsIG9yIHJldHVybiBudWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgU291bmQgSURcbiAgICAgKiBAcmV0dXJuIHtPYmplY3R9ICAgIFNvdW5kIG9iamVjdCBvciBudWxsLlxuICAgICAqL1xuICAgIF9zb3VuZEJ5SWQ6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBmaW5kIHRoZSBvbmUgd2l0aCB0aGlzIElELlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoaWQgPT09IHNlbGYuX3NvdW5kc1tpXS5faWQpIHtcbiAgICAgICAgICByZXR1cm4gc2VsZi5fc291bmRzW2ldO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBudWxsO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm4gYW4gaW5hY3RpdmUgc291bmQgZnJvbSB0aGUgcG9vbCBvciBjcmVhdGUgYSBuZXcgb25lLlxuICAgICAqIEByZXR1cm4ge1NvdW5kfSBTb3VuZCBwbGF5YmFjayBvYmplY3QuXG4gICAgICovXG4gICAgX2luYWN0aXZlU291bmQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBzZWxmLl9kcmFpbigpO1xuXG4gICAgICAvLyBGaW5kIHRoZSBmaXJzdCBpbmFjdGl2ZSBub2RlIHRvIHJlY3ljbGUuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX3NvdW5kc1tpXS5yZXNldCgpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGluYWN0aXZlIG5vZGUgd2FzIGZvdW5kLCBjcmVhdGUgYSBuZXcgb25lLlxuICAgICAgcmV0dXJuIG5ldyBTb3VuZChzZWxmKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRHJhaW4gZXhjZXNzIGluYWN0aXZlIHNvdW5kcyBmcm9tIHRoZSBwb29sLlxuICAgICAqL1xuICAgIF9kcmFpbjogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgbGltaXQgPSBzZWxmLl9wb29sO1xuICAgICAgdmFyIGNudCA9IDA7XG4gICAgICB2YXIgaSA9IDA7XG5cbiAgICAgIC8vIElmIHRoZXJlIGFyZSBsZXNzIHNvdW5kcyB0aGFuIHRoZSBtYXggcG9vbCBzaXplLCB3ZSBhcmUgZG9uZS5cbiAgICAgIGlmIChzZWxmLl9zb3VuZHMubGVuZ3RoIDwgbGltaXQpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBDb3VudCB0aGUgbnVtYmVyIG9mIGluYWN0aXZlIHNvdW5kcy5cbiAgICAgIGZvciAoaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIGNudCsrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFJlbW92ZSBleGNlc3MgaW5hY3RpdmUgc291bmRzLCBnb2luZyBpbiByZXZlcnNlIG9yZGVyLlxuICAgICAgZm9yIChpPXNlbGYuX3NvdW5kcy5sZW5ndGggLSAxOyBpPj0wOyBpLS0pIHtcbiAgICAgICAgaWYgKGNudCA8PSBsaW1pdCkge1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgLy8gRGlzY29ubmVjdCB0aGUgYXVkaW8gc291cmNlIHdoZW4gdXNpbmcgV2ViIEF1ZGlvLlxuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzZWxmLl9zb3VuZHNbaV0uX25vZGUpIHtcbiAgICAgICAgICAgIHNlbGYuX3NvdW5kc1tpXS5fbm9kZS5kaXNjb25uZWN0KDApO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIFJlbW92ZSBzb3VuZHMgdW50aWwgd2UgaGF2ZSB0aGUgcG9vbCBzaXplLlxuICAgICAgICAgIHNlbGYuX3NvdW5kcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgY250LS07XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0IGFsbCBJRCdzIGZyb20gdGhlIHNvdW5kcyBwb29sLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgT25seSByZXR1cm4gb25lIElEIGlmIG9uZSBpcyBwYXNzZWQuXG4gICAgICogQHJldHVybiB7QXJyYXl9ICAgIEFycmF5IG9mIElEcy5cbiAgICAgKi9cbiAgICBfZ2V0U291bmRJZHM6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHZhciBpZHMgPSBbXTtcbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlkcy5wdXNoKHNlbGYuX3NvdW5kc1tpXS5faWQpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGlkcztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiBbaWRdO1xuICAgICAgfVxuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMb2FkIHRoZSBzb3VuZCBiYWNrIGludG8gdGhlIGJ1ZmZlciBzb3VyY2UuXG4gICAgICogQHBhcmFtICB7U291bmR9IHNvdW5kIFRoZSBzb3VuZCBvYmplY3QgdG8gd29yayB3aXRoLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX3JlZnJlc2hCdWZmZXI6IGZ1bmN0aW9uKHNvdW5kKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFNldHVwIHRoZSBidWZmZXIgc291cmNlIGZvciBwbGF5YmFjay5cbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSA9IEhvd2xlci5jdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UuYnVmZmVyID0gY2FjaGVbc2VsZi5fc3JjXTtcblxuICAgICAgLy8gQ29ubmVjdCB0byB0aGUgY29ycmVjdCBub2RlLlxuICAgICAgaWYgKHNvdW5kLl9wYW5uZXIpIHtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmNvbm5lY3Qoc291bmQuX3Bhbm5lcik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UuY29ubmVjdChzb3VuZC5fbm9kZSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNldHVwIGxvb3BpbmcgYW5kIHBsYXliYWNrIHJhdGUuXG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcCA9IHNvdW5kLl9sb29wO1xuICAgICAgaWYgKHNvdW5kLl9sb29wKSB7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wU3RhcnQgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3BFbmQgPSBzb3VuZC5fc3RvcCB8fCAwO1xuICAgICAgfVxuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnBsYXliYWNrUmF0ZS5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcmF0ZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBQcmV2ZW50IG1lbW9yeSBsZWFrcyBieSBjbGVhbmluZyB1cCB0aGUgYnVmZmVyIHNvdXJjZSBhZnRlciBwbGF5YmFjay5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IG5vZGUgU291bmQncyBhdWRpbyBub2RlIGNvbnRhaW5pbmcgdGhlIGJ1ZmZlciBzb3VyY2UuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfY2xlYW5CdWZmZXI6IGZ1bmN0aW9uKG5vZGUpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBpc0lPUyA9IEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnZlbmRvci5pbmRleE9mKCdBcHBsZScpID49IDA7XG5cbiAgICAgIGlmICghbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIGlmIChIb3dsZXIuX3NjcmF0Y2hCdWZmZXIgJiYgbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgbm9kZS5idWZmZXJTb3VyY2Uub25lbmRlZCA9IG51bGw7XG4gICAgICAgIG5vZGUuYnVmZmVyU291cmNlLmRpc2Nvbm5lY3QoMCk7XG4gICAgICAgIGlmIChpc0lPUykge1xuICAgICAgICAgIHRyeSB7IG5vZGUuYnVmZmVyU291cmNlLmJ1ZmZlciA9IEhvd2xlci5fc2NyYXRjaEJ1ZmZlcjsgfSBjYXRjaChlKSB7fVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICBub2RlLmJ1ZmZlclNvdXJjZSA9IG51bGw7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTZXQgdGhlIHNvdXJjZSB0byBhIDAtc2Vjb25kIHNpbGVuY2UgdG8gc3RvcCBhbnkgZG93bmxvYWRpbmcgKGV4Y2VwdCBpbiBJRSkuXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBub2RlIEF1ZGlvIG5vZGUgdG8gY2xlYXIuXG4gICAgICovXG4gICAgX2NsZWFyU291bmQ6IGZ1bmN0aW9uKG5vZGUpIHtcbiAgICAgIHZhciBjaGVja0lFID0gL01TSUUgfFRyaWRlbnRcXC8vLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IudXNlckFnZW50KTtcbiAgICAgIGlmICghY2hlY2tJRSkge1xuICAgICAgICBub2RlLnNyYyA9ICdkYXRhOmF1ZGlvL3dhdjtiYXNlNjQsVWtsR1JpZ0FBQUJYUVZaRlptMTBJQklBQUFBQkFBRUFSS3dBQUloWUFRQUNBQkFBQUFCa1lYUmhBZ0FBQUFFQSc7XG4gICAgICB9XG4gICAgfVxuICB9O1xuXG4gIC8qKiBTaW5nbGUgU291bmQgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogU2V0dXAgdGhlIHNvdW5kIG9iamVjdCwgd2hpY2ggZWFjaCBub2RlIGF0dGFjaGVkIHRvIGEgSG93bCBncm91cCBpcyBjb250YWluZWQgaW4uXG4gICAqIEBwYXJhbSB7T2JqZWN0fSBob3dsIFRoZSBIb3dsIHBhcmVudCBncm91cC5cbiAgICovXG4gIHZhciBTb3VuZCA9IGZ1bmN0aW9uKGhvd2wpIHtcbiAgICB0aGlzLl9wYXJlbnQgPSBob3dsO1xuICAgIHRoaXMuaW5pdCgpO1xuICB9O1xuICBTb3VuZC5wcm90b3R5cGUgPSB7XG4gICAgLyoqXG4gICAgICogSW5pdGlhbGl6ZSBhIG5ldyBTb3VuZCBvYmplY3QuXG4gICAgICogQHJldHVybiB7U291bmR9XG4gICAgICovXG4gICAgaW5pdDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBTZXR1cCB0aGUgZGVmYXVsdCBwYXJhbWV0ZXJzLlxuICAgICAgc2VsZi5fbXV0ZWQgPSBwYXJlbnQuX211dGVkO1xuICAgICAgc2VsZi5fbG9vcCA9IHBhcmVudC5fbG9vcDtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IHBhcmVudC5fdm9sdW1lO1xuICAgICAgc2VsZi5fcmF0ZSA9IHBhcmVudC5fcmF0ZTtcbiAgICAgIHNlbGYuX3NlZWsgPSAwO1xuICAgICAgc2VsZi5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX2VuZGVkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAvLyBHZW5lcmF0ZSBhIHVuaXF1ZSBJRCBmb3IgdGhpcyBzb3VuZC5cbiAgICAgIHNlbGYuX2lkID0gKytIb3dsZXIuX2NvdW50ZXI7XG5cbiAgICAgIC8vIEFkZCBpdHNlbGYgdG8gdGhlIHBhcmVudCdzIHBvb2wuXG4gICAgICBwYXJlbnQuX3NvdW5kcy5wdXNoKHNlbGYpO1xuXG4gICAgICAvLyBDcmVhdGUgdGhlIG5ldyBub2RlLlxuICAgICAgc2VsZi5jcmVhdGUoKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENyZWF0ZSBhbmQgc2V0dXAgYSBuZXcgc291bmQgb2JqZWN0LCB3aGV0aGVyIEhUTUw1IEF1ZGlvIG9yIFdlYiBBdWRpby5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICAgKi9cbiAgICBjcmVhdGU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcbiAgICAgIHZhciB2b2x1bWUgPSAoSG93bGVyLl9tdXRlZCB8fCBzZWxmLl9tdXRlZCB8fCBzZWxmLl9wYXJlbnQuX211dGVkKSA/IDAgOiBzZWxmLl92b2x1bWU7XG5cbiAgICAgIGlmIChwYXJlbnQuX3dlYkF1ZGlvKSB7XG4gICAgICAgIC8vIENyZWF0ZSB0aGUgZ2FpbiBub2RlIGZvciBjb250cm9sbGluZyB2b2x1bWUgKHRoZSBzb3VyY2Ugd2lsbCBjb25uZWN0IHRvIHRoaXMpLlxuICAgICAgICBzZWxmLl9ub2RlID0gKHR5cGVvZiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4gPT09ICd1bmRlZmluZWQnKSA/IEhvd2xlci5jdHguY3JlYXRlR2Fpbk5vZGUoKSA6IEhvd2xlci5jdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzZWxmLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUodm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc2VsZi5fbm9kZS5wYXVzZWQgPSB0cnVlO1xuICAgICAgICBzZWxmLl9ub2RlLmNvbm5lY3QoSG93bGVyLm1hc3RlckdhaW4pO1xuICAgICAgfSBlbHNlIGlmICghSG93bGVyLm5vQXVkaW8pIHtcbiAgICAgICAgLy8gR2V0IGFuIHVubG9ja2VkIEF1ZGlvIG9iamVjdCBmcm9tIHRoZSBwb29sLlxuICAgICAgICBzZWxmLl9ub2RlID0gSG93bGVyLl9vYnRhaW5IdG1sNUF1ZGlvKCk7XG5cbiAgICAgICAgLy8gTGlzdGVuIGZvciBlcnJvcnMgKGh0dHA6Ly9kZXYudzMub3JnL2h0bWw1L3NwZWMtYXV0aG9yLXZpZXcvc3BlYy5odG1sI21lZGlhZXJyb3IpLlxuICAgICAgICBzZWxmLl9lcnJvckZuID0gc2VsZi5fZXJyb3JMaXN0ZW5lci5iaW5kKHNlbGYpO1xuICAgICAgICBzZWxmLl9ub2RlLmFkZEV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgc2VsZi5fZXJyb3JGbiwgZmFsc2UpO1xuXG4gICAgICAgIC8vIExpc3RlbiBmb3IgJ2NhbnBsYXl0aHJvdWdoJyBldmVudCB0byBsZXQgdXMga25vdyB0aGUgc291bmQgaXMgcmVhZHkuXG4gICAgICAgIHNlbGYuX2xvYWRGbiA9IHNlbGYuX2xvYWRMaXN0ZW5lci5iaW5kKHNlbGYpO1xuICAgICAgICBzZWxmLl9ub2RlLmFkZEV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIHNlbGYuX2xvYWRGbiwgZmFsc2UpO1xuXG4gICAgICAgIC8vIExpc3RlbiBmb3IgdGhlICdlbmRlZCcgZXZlbnQgb24gdGhlIHNvdW5kIHRvIGFjY291bnQgZm9yIGVkZ2UtY2FzZSB3aGVyZVxuICAgICAgICAvLyBhIGZpbml0ZSBzb3VuZCBoYXMgYSBkdXJhdGlvbiBvZiBJbmZpbml0eS5cbiAgICAgICAgc2VsZi5fZW5kRm4gPSBzZWxmLl9lbmRMaXN0ZW5lci5iaW5kKHNlbGYpO1xuICAgICAgICBzZWxmLl9ub2RlLmFkZEV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBTZXR1cCB0aGUgbmV3IGF1ZGlvIG5vZGUuXG4gICAgICAgIHNlbGYuX25vZGUuc3JjID0gcGFyZW50Ll9zcmM7XG4gICAgICAgIHNlbGYuX25vZGUucHJlbG9hZCA9IHBhcmVudC5fcHJlbG9hZCA9PT0gdHJ1ZSA/ICdhdXRvJyA6IHBhcmVudC5fcHJlbG9hZDtcbiAgICAgICAgc2VsZi5fbm9kZS52b2x1bWUgPSB2b2x1bWUgKiBIb3dsZXIudm9sdW1lKCk7XG5cbiAgICAgICAgLy8gQmVnaW4gbG9hZGluZyB0aGUgc291cmNlLlxuICAgICAgICBzZWxmLl9ub2RlLmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJlc2V0IHRoZSBwYXJhbWV0ZXJzIG9mIHRoaXMgc291bmQgdG8gdGhlIG9yaWdpbmFsIHN0YXRlIChmb3IgcmVjeWNsZSkuXG4gICAgICogQHJldHVybiB7U291bmR9XG4gICAgICovXG4gICAgcmVzZXQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gUmVzZXQgYWxsIG9mIHRoZSBwYXJhbWV0ZXJzIG9mIHRoaXMgc291bmQuXG4gICAgICBzZWxmLl9tdXRlZCA9IHBhcmVudC5fbXV0ZWQ7XG4gICAgICBzZWxmLl9sb29wID0gcGFyZW50Ll9sb29wO1xuICAgICAgc2VsZi5fdm9sdW1lID0gcGFyZW50Ll92b2x1bWU7XG4gICAgICBzZWxmLl9yYXRlID0gcGFyZW50Ll9yYXRlO1xuICAgICAgc2VsZi5fc2VlayA9IDA7XG4gICAgICBzZWxmLl9yYXRlU2VlayA9IDA7XG4gICAgICBzZWxmLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgc2VsZi5fZW5kZWQgPSB0cnVlO1xuICAgICAgc2VsZi5fc3ByaXRlID0gJ19fZGVmYXVsdCc7XG5cbiAgICAgIC8vIEdlbmVyYXRlIGEgbmV3IElEIHNvIHRoYXQgaXQgaXNuJ3QgY29uZnVzZWQgd2l0aCB0aGUgcHJldmlvdXMgc291bmQuXG4gICAgICBzZWxmLl9pZCA9ICsrSG93bGVyLl9jb3VudGVyO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSFRNTDUgQXVkaW8gZXJyb3IgbGlzdGVuZXIgY2FsbGJhY2suXG4gICAgICovXG4gICAgX2Vycm9yTGlzdGVuZXI6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBGaXJlIGFuIGVycm9yIGV2ZW50IGFuZCBwYXNzIGJhY2sgdGhlIGNvZGUuXG4gICAgICBzZWxmLl9wYXJlbnQuX2VtaXQoJ2xvYWRlcnJvcicsIHNlbGYuX2lkLCBzZWxmLl9ub2RlLmVycm9yID8gc2VsZi5fbm9kZS5lcnJvci5jb2RlIDogMCk7XG5cbiAgICAgIC8vIENsZWFyIHRoZSBldmVudCBsaXN0ZW5lci5cbiAgICAgIHNlbGYuX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZXJyb3InLCBzZWxmLl9lcnJvckZuLCBmYWxzZSk7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhUTUw1IEF1ZGlvIGNhbnBsYXl0aHJvdWdoIGxpc3RlbmVyIGNhbGxiYWNrLlxuICAgICAqL1xuICAgIF9sb2FkTGlzdGVuZXI6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gUm91bmQgdXAgdGhlIGR1cmF0aW9uIHRvIGFjY291bnQgZm9yIHRoZSBsb3dlciBwcmVjaXNpb24gaW4gSFRNTDUgQXVkaW8uXG4gICAgICBwYXJlbnQuX2R1cmF0aW9uID0gTWF0aC5jZWlsKHNlbGYuX25vZGUuZHVyYXRpb24gKiAxMCkgLyAxMDtcblxuICAgICAgLy8gU2V0dXAgYSBzcHJpdGUgaWYgbm9uZSBpcyBkZWZpbmVkLlxuICAgICAgaWYgKE9iamVjdC5rZXlzKHBhcmVudC5fc3ByaXRlKS5sZW5ndGggPT09IDApIHtcbiAgICAgICAgcGFyZW50Ll9zcHJpdGUgPSB7X19kZWZhdWx0OiBbMCwgcGFyZW50Ll9kdXJhdGlvbiAqIDEwMDBdfTtcbiAgICAgIH1cblxuICAgICAgaWYgKHBhcmVudC5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICAgIHBhcmVudC5fc3RhdGUgPSAnbG9hZGVkJztcbiAgICAgICAgcGFyZW50Ll9lbWl0KCdsb2FkJyk7XG4gICAgICAgIHBhcmVudC5fbG9hZFF1ZXVlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIENsZWFyIHRoZSBldmVudCBsaXN0ZW5lci5cbiAgICAgIHNlbGYuX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgc2VsZi5fbG9hZEZuLCBmYWxzZSk7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhUTUw1IEF1ZGlvIGVuZGVkIGxpc3RlbmVyIGNhbGxiYWNrLlxuICAgICAqL1xuICAgIF9lbmRMaXN0ZW5lcjogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBPbmx5IGhhbmRsZSB0aGUgYGVuZGVkYGAgZXZlbnQgaWYgdGhlIGR1cmF0aW9uIGlzIEluZmluaXR5LlxuICAgICAgaWYgKHBhcmVudC5fZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgcGFyZW50IGR1cmF0aW9uIHRvIG1hdGNoIHRoZSByZWFsIGF1ZGlvIGR1cmF0aW9uLlxuICAgICAgICAvLyBSb3VuZCB1cCB0aGUgZHVyYXRpb24gdG8gYWNjb3VudCBmb3IgdGhlIGxvd2VyIHByZWNpc2lvbiBpbiBIVE1MNSBBdWRpby5cbiAgICAgICAgcGFyZW50Ll9kdXJhdGlvbiA9IE1hdGguY2VpbChzZWxmLl9ub2RlLmR1cmF0aW9uICogMTApIC8gMTA7XG5cbiAgICAgICAgLy8gVXBkYXRlIHRoZSBzcHJpdGUgdGhhdCBjb3JyZXNwb25kcyB0byB0aGUgcmVhbCBkdXJhdGlvbi5cbiAgICAgICAgaWYgKHBhcmVudC5fc3ByaXRlLl9fZGVmYXVsdFsxXSA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgICBwYXJlbnQuX3Nwcml0ZS5fX2RlZmF1bHRbMV0gPSBwYXJlbnQuX2R1cmF0aW9uICogMTAwMDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFJ1biB0aGUgcmVndWxhciBlbmRlZCBtZXRob2QuXG4gICAgICAgIHBhcmVudC5fZW5kZWQoc2VsZik7XG4gICAgICB9XG5cbiAgICAgIC8vIENsZWFyIHRoZSBldmVudCBsaXN0ZW5lciBzaW5jZSB0aGUgZHVyYXRpb24gaXMgbm93IGNvcnJlY3QuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kRm4sIGZhbHNlKTtcbiAgICB9XG4gIH07XG5cbiAgLyoqIEhlbHBlciBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIHZhciBjYWNoZSA9IHt9O1xuXG4gIC8qKlxuICAgKiBCdWZmZXIgYSBzb3VuZCBmcm9tIFVSTCwgRGF0YSBVUkkgb3IgY2FjaGUgYW5kIGRlY29kZSB0byBhdWRpbyBzb3VyY2UgKFdlYiBBdWRpbyBBUEkpLlxuICAgKiBAcGFyYW0gIHtIb3dsfSBzZWxmXG4gICAqL1xuICB2YXIgbG9hZEJ1ZmZlciA9IGZ1bmN0aW9uKHNlbGYpIHtcbiAgICB2YXIgdXJsID0gc2VsZi5fc3JjO1xuXG4gICAgLy8gQ2hlY2sgaWYgdGhlIGJ1ZmZlciBoYXMgYWxyZWFkeSBiZWVuIGNhY2hlZCBhbmQgdXNlIGl0IGluc3RlYWQuXG4gICAgaWYgKGNhY2hlW3VybF0pIHtcbiAgICAgIC8vIFNldCB0aGUgZHVyYXRpb24gZnJvbSB0aGUgY2FjaGUuXG4gICAgICBzZWxmLl9kdXJhdGlvbiA9IGNhY2hlW3VybF0uZHVyYXRpb247XG5cbiAgICAgIC8vIExvYWQgdGhlIHNvdW5kIGludG8gdGhpcyBIb3dsLlxuICAgICAgbG9hZFNvdW5kKHNlbGYpO1xuXG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKC9eZGF0YTpbXjtdKztiYXNlNjQsLy50ZXN0KHVybCkpIHtcbiAgICAgIC8vIERlY29kZSB0aGUgYmFzZTY0IGRhdGEgVVJJIHdpdGhvdXQgWEhSLCBzaW5jZSBzb21lIGJyb3dzZXJzIGRvbid0IHN1cHBvcnQgaXQuXG4gICAgICB2YXIgZGF0YSA9IGF0b2IodXJsLnNwbGl0KCcsJylbMV0pO1xuICAgICAgdmFyIGRhdGFWaWV3ID0gbmV3IFVpbnQ4QXJyYXkoZGF0YS5sZW5ndGgpO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPGRhdGEubGVuZ3RoOyArK2kpIHtcbiAgICAgICAgZGF0YVZpZXdbaV0gPSBkYXRhLmNoYXJDb2RlQXQoaSk7XG4gICAgICB9XG5cbiAgICAgIGRlY29kZUF1ZGlvRGF0YShkYXRhVmlldy5idWZmZXIsIHNlbGYpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBMb2FkIHRoZSBidWZmZXIgZnJvbSB0aGUgVVJMLlxuICAgICAgdmFyIHhociA9IG5ldyBYTUxIdHRwUmVxdWVzdCgpO1xuICAgICAgeGhyLm9wZW4oc2VsZi5feGhyLm1ldGhvZCwgdXJsLCB0cnVlKTtcbiAgICAgIHhoci53aXRoQ3JlZGVudGlhbHMgPSBzZWxmLl94aHIud2l0aENyZWRlbnRpYWxzO1xuICAgICAgeGhyLnJlc3BvbnNlVHlwZSA9ICdhcnJheWJ1ZmZlcic7XG5cbiAgICAgIC8vIEFwcGx5IGFueSBjdXN0b20gaGVhZGVycyB0byB0aGUgcmVxdWVzdC5cbiAgICAgIGlmIChzZWxmLl94aHIuaGVhZGVycykge1xuICAgICAgICBPYmplY3Qua2V5cyhzZWxmLl94aHIuaGVhZGVycykuZm9yRWFjaChmdW5jdGlvbihrZXkpIHtcbiAgICAgICAgICB4aHIuc2V0UmVxdWVzdEhlYWRlcihrZXksIHNlbGYuX3hoci5oZWFkZXJzW2tleV0pO1xuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgeGhyLm9ubG9hZCA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBNYWtlIHN1cmUgd2UgZ2V0IGEgc3VjY2Vzc2Z1bCByZXNwb25zZSBiYWNrLlxuICAgICAgICB2YXIgY29kZSA9ICh4aHIuc3RhdHVzICsgJycpWzBdO1xuICAgICAgICBpZiAoY29kZSAhPT0gJzAnICYmIGNvZGUgIT09ICcyJyAmJiBjb2RlICE9PSAnMycpIHtcbiAgICAgICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnRmFpbGVkIGxvYWRpbmcgYXVkaW8gZmlsZSB3aXRoIHN0YXR1czogJyArIHhoci5zdGF0dXMgKyAnLicpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGRlY29kZUF1ZGlvRGF0YSh4aHIucmVzcG9uc2UsIHNlbGYpO1xuICAgICAgfTtcbiAgICAgIHhoci5vbmVycm9yID0gZnVuY3Rpb24oKSB7XG4gICAgICAgIC8vIElmIHRoZXJlIGlzIGFuIGVycm9yLCBzd2l0Y2ggdG8gSFRNTDUgQXVkaW8uXG4gICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIHNlbGYuX2h0bWw1ID0gdHJ1ZTtcbiAgICAgICAgICBzZWxmLl93ZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgICAgIHNlbGYuX3NvdW5kcyA9IFtdO1xuICAgICAgICAgIGRlbGV0ZSBjYWNoZVt1cmxdO1xuICAgICAgICAgIHNlbGYubG9hZCgpO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc2FmZVhoclNlbmQoeGhyKTtcbiAgICB9XG4gIH07XG5cbiAgLyoqXG4gICAqIFNlbmQgdGhlIFhIUiByZXF1ZXN0IHdyYXBwZWQgaW4gYSB0cnkvY2F0Y2guXG4gICAqIEBwYXJhbSAge09iamVjdH0geGhyIFhIUiB0byBzZW5kLlxuICAgKi9cbiAgdmFyIHNhZmVYaHJTZW5kID0gZnVuY3Rpb24oeGhyKSB7XG4gICAgdHJ5IHtcbiAgICAgIHhoci5zZW5kKCk7XG4gICAgfSBjYXRjaCAoZSkge1xuICAgICAgeGhyLm9uZXJyb3IoKTtcbiAgICB9XG4gIH07XG5cbiAgLyoqXG4gICAqIERlY29kZSBhdWRpbyBkYXRhIGZyb20gYW4gYXJyYXkgYnVmZmVyLlxuICAgKiBAcGFyYW0gIHtBcnJheUJ1ZmZlcn0gYXJyYXlidWZmZXIgVGhlIGF1ZGlvIGRhdGEuXG4gICAqIEBwYXJhbSAge0hvd2x9ICAgICAgICBzZWxmXG4gICAqL1xuICB2YXIgZGVjb2RlQXVkaW9EYXRhID0gZnVuY3Rpb24oYXJyYXlidWZmZXIsIHNlbGYpIHtcbiAgICAvLyBGaXJlIGEgbG9hZCBlcnJvciBpZiBzb21ldGhpbmcgYnJva2UuXG4gICAgdmFyIGVycm9yID0gZnVuY3Rpb24oKSB7XG4gICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnRGVjb2RpbmcgYXVkaW8gZGF0YSBmYWlsZWQuJyk7XG4gICAgfTtcblxuICAgIC8vIExvYWQgdGhlIHNvdW5kIG9uIHN1Y2Nlc3MuXG4gICAgdmFyIHN1Y2Nlc3MgPSBmdW5jdGlvbihidWZmZXIpIHtcbiAgICAgIGlmIChidWZmZXIgJiYgc2VsZi5fc291bmRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY2FjaGVbc2VsZi5fc3JjXSA9IGJ1ZmZlcjtcbiAgICAgICAgbG9hZFNvdW5kKHNlbGYsIGJ1ZmZlcik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBlcnJvcigpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICAvLyBEZWNvZGUgdGhlIGJ1ZmZlciBpbnRvIGFuIGF1ZGlvIHNvdXJjZS5cbiAgICBpZiAodHlwZW9mIFByb21pc2UgIT09ICd1bmRlZmluZWQnICYmIEhvd2xlci5jdHguZGVjb2RlQXVkaW9EYXRhLmxlbmd0aCA9PT0gMSkge1xuICAgICAgSG93bGVyLmN0eC5kZWNvZGVBdWRpb0RhdGEoYXJyYXlidWZmZXIpLnRoZW4oc3VjY2VzcykuY2F0Y2goZXJyb3IpO1xuICAgIH0gZWxzZSB7XG4gICAgICBIb3dsZXIuY3R4LmRlY29kZUF1ZGlvRGF0YShhcnJheWJ1ZmZlciwgc3VjY2VzcywgZXJyb3IpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBTb3VuZCBpcyBub3cgbG9hZGVkLCBzbyBmaW5pc2ggc2V0dGluZyBldmVyeXRoaW5nIHVwIGFuZCBmaXJlIHRoZSBsb2FkZWQgZXZlbnQuXG4gICAqIEBwYXJhbSAge0hvd2x9IHNlbGZcbiAgICogQHBhcmFtICB7T2JqZWN0fSBidWZmZXIgVGhlIGRlY29kZWQgYnVmZmVyIHNvdW5kIHNvdXJjZS5cbiAgICovXG4gIHZhciBsb2FkU291bmQgPSBmdW5jdGlvbihzZWxmLCBidWZmZXIpIHtcbiAgICAvLyBTZXQgdGhlIGR1cmF0aW9uLlxuICAgIGlmIChidWZmZXIgJiYgIXNlbGYuX2R1cmF0aW9uKSB7XG4gICAgICBzZWxmLl9kdXJhdGlvbiA9IGJ1ZmZlci5kdXJhdGlvbjtcbiAgICB9XG5cbiAgICAvLyBTZXR1cCBhIHNwcml0ZSBpZiBub25lIGlzIGRlZmluZWQuXG4gICAgaWYgKE9iamVjdC5rZXlzKHNlbGYuX3Nwcml0ZSkubGVuZ3RoID09PSAwKSB7XG4gICAgICBzZWxmLl9zcHJpdGUgPSB7X19kZWZhdWx0OiBbMCwgc2VsZi5fZHVyYXRpb24gKiAxMDAwXX07XG4gICAgfVxuXG4gICAgLy8gRmlyZSB0aGUgbG9hZGVkIGV2ZW50LlxuICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRlZCc7XG4gICAgICBzZWxmLl9lbWl0KCdsb2FkJyk7XG4gICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICB9XG4gIH07XG5cbiAgLyoqXG4gICAqIFNldHVwIHRoZSBhdWRpbyBjb250ZXh0IHdoZW4gYXZhaWxhYmxlLCBvciBzd2l0Y2ggdG8gSFRNTDUgQXVkaW8gbW9kZS5cbiAgICovXG4gIHZhciBzZXR1cEF1ZGlvQ29udGV4dCA9IGZ1bmN0aW9uKCkge1xuICAgIC8vIElmIHdlIGhhdmUgYWxyZWFkeSBkZXRlY3RlZCB0aGF0IFdlYiBBdWRpbyBpc24ndCBzdXBwb3J0ZWQsIGRvbid0IHJ1biB0aGlzIHN0ZXAgYWdhaW4uXG4gICAgaWYgKCFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIHdlIGFyZSB1c2luZyBXZWIgQXVkaW8gYW5kIHNldHVwIHRoZSBBdWRpb0NvbnRleHQgaWYgd2UgYXJlLlxuICAgIHRyeSB7XG4gICAgICBpZiAodHlwZW9mIEF1ZGlvQ29udGV4dCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgSG93bGVyLmN0eCA9IG5ldyBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH0gZWxzZSBpZiAodHlwZW9mIHdlYmtpdEF1ZGlvQ29udGV4dCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgSG93bGVyLmN0eCA9IG5ldyB3ZWJraXRBdWRpb0NvbnRleHQoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIEhvd2xlci51c2luZ1dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICB9XG4gICAgfSBjYXRjaChlKSB7XG4gICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBhdWRpbyBjb250ZXh0IGNyZWF0aW9uIHN0aWxsIGZhaWxlZCwgc2V0IHVzaW5nIHdlYiBhdWRpbyB0byBmYWxzZS5cbiAgICBpZiAoIUhvd2xlci5jdHgpIHtcbiAgICAgIEhvd2xlci51c2luZ1dlYkF1ZGlvID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgYSB3ZWJ2aWV3IGlzIGJlaW5nIHVzZWQgb24gaU9TOCBvciBlYXJsaWVyIChyYXRoZXIgdGhhbiB0aGUgYnJvd3NlcikuXG4gICAgLy8gSWYgaXQgaXMsIGRpc2FibGUgV2ViIEF1ZGlvIGFzIGl0IGNhdXNlcyBjcmFzaGluZy5cbiAgICB2YXIgaU9TID0gKC9pUChob25lfG9kfGFkKS8udGVzdChIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci5wbGF0Zm9ybSkpO1xuICAgIHZhciBhcHBWZXJzaW9uID0gSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IuYXBwVmVyc2lvbi5tYXRjaCgvT1MgKFxcZCspXyhcXGQrKV8/KFxcZCspPy8pO1xuICAgIHZhciB2ZXJzaW9uID0gYXBwVmVyc2lvbiA/IHBhcnNlSW50KGFwcFZlcnNpb25bMV0sIDEwKSA6IG51bGw7XG4gICAgaWYgKGlPUyAmJiB2ZXJzaW9uICYmIHZlcnNpb24gPCA5KSB7XG4gICAgICB2YXIgc2FmYXJpID0gL3NhZmFyaS8udGVzdChIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci51c2VyQWdlbnQudG9Mb3dlckNhc2UoKSk7XG4gICAgICBpZiAoSG93bGVyLl9uYXZpZ2F0b3IgJiYgIXNhZmFyaSkge1xuICAgICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENyZWF0ZSBhbmQgZXhwb3NlIHRoZSBtYXN0ZXIgR2Fpbk5vZGUgd2hlbiB1c2luZyBXZWIgQXVkaW8gKHVzZWZ1bCBmb3IgcGx1Z2lucyBvciBhZHZhbmNlZCB1c2FnZSkuXG4gICAgaWYgKEhvd2xlci51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICBIb3dsZXIubWFzdGVyR2FpbiA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVHYWluID09PSAndW5kZWZpbmVkJykgPyBIb3dsZXIuY3R4LmNyZWF0ZUdhaW5Ob2RlKCkgOiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIEhvd2xlci5tYXN0ZXJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoSG93bGVyLl9tdXRlZCA/IDAgOiBIb3dsZXIuX3ZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICBIb3dsZXIubWFzdGVyR2Fpbi5jb25uZWN0KEhvd2xlci5jdHguZGVzdGluYXRpb24pO1xuICAgIH1cblxuICAgIC8vIFJlLXJ1biB0aGUgc2V0dXAgb24gSG93bGVyLlxuICAgIEhvd2xlci5fc2V0dXAoKTtcbiAgfTtcblxuICAvLyBBZGQgc3VwcG9ydCBmb3IgQU1EIChBc3luY2hyb25vdXMgTW9kdWxlIERlZmluaXRpb24pIGxpYnJhcmllcyBzdWNoIGFzIHJlcXVpcmUuanMuXG4gIGlmICh0eXBlb2YgZGVmaW5lID09PSAnZnVuY3Rpb24nICYmIGRlZmluZS5hbWQpIHtcbiAgICBkZWZpbmUoW10sIGZ1bmN0aW9uKCkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgSG93bGVyOiBIb3dsZXIsXG4gICAgICAgIEhvd2w6IEhvd2xcbiAgICAgIH07XG4gICAgfSk7XG4gIH1cblxuICAvLyBBZGQgc3VwcG9ydCBmb3IgQ29tbW9uSlMgbGlicmFyaWVzIHN1Y2ggYXMgYnJvd3NlcmlmeS5cbiAgaWYgKHR5cGVvZiBleHBvcnRzICE9PSAndW5kZWZpbmVkJykge1xuICAgIGV4cG9ydHMuSG93bGVyID0gSG93bGVyO1xuICAgIGV4cG9ydHMuSG93bCA9IEhvd2w7XG4gIH1cblxuICAvLyBBZGQgdG8gZ2xvYmFsIGluIE5vZGUuanMgKGZvciB0ZXN0aW5nLCBldGMpLlxuICBpZiAodHlwZW9mIGdsb2JhbCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICBnbG9iYWwuSG93bGVyR2xvYmFsID0gSG93bGVyR2xvYmFsO1xuICAgIGdsb2JhbC5Ib3dsZXIgPSBIb3dsZXI7XG4gICAgZ2xvYmFsLkhvd2wgPSBIb3dsO1xuICAgIGdsb2JhbC5Tb3VuZCA9IFNvdW5kO1xuICB9IGVsc2UgaWYgKHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnKSB7ICAvLyBEZWZpbmUgZ2xvYmFsbHkgaW4gY2FzZSBBTUQgaXMgbm90IGF2YWlsYWJsZSBvciB1bnVzZWQuXG4gICAgd2luZG93Lkhvd2xlckdsb2JhbCA9IEhvd2xlckdsb2JhbDtcbiAgICB3aW5kb3cuSG93bGVyID0gSG93bGVyO1xuICAgIHdpbmRvdy5Ib3dsID0gSG93bDtcbiAgICB3aW5kb3cuU291bmQgPSBTb3VuZDtcbiAgfVxufSkoKTtcblxuXG4vKiFcbiAqICBTcGF0aWFsIFBsdWdpbiAtIEFkZHMgc3VwcG9ydCBmb3Igc3RlcmVvIGFuZCAzRCBhdWRpbyB3aGVyZSBXZWIgQXVkaW8gaXMgc3VwcG9ydGVkLlxuICogIFxuICogIGhvd2xlci5qcyB2Mi4yLjRcbiAqICBob3dsZXJqcy5jb21cbiAqXG4gKiAgKGMpIDIwMTMtMjAyMCwgSmFtZXMgU2ltcHNvbiBvZiBHb2xkRmlyZSBTdHVkaW9zXG4gKiAgZ29sZGZpcmVzdHVkaW9zLmNvbVxuICpcbiAqICBNSVQgTGljZW5zZVxuICovXG5cbihmdW5jdGlvbigpIHtcblxuICAndXNlIHN0cmljdCc7XG5cbiAgLy8gU2V0dXAgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLl9wb3MgPSBbMCwgMCwgMF07XG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUuX29yaWVudGF0aW9uID0gWzAsIDAsIC0xLCAwLCAxLCAwXTtcblxuICAvKiogR2xvYmFsIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIEhlbHBlciBtZXRob2QgdG8gdXBkYXRlIHRoZSBzdGVyZW8gcGFubmluZyBwb3NpdGlvbiBvZiBhbGwgY3VycmVudCBIb3dscy5cbiAgICogRnV0dXJlIEhvd2xzIHdpbGwgbm90IHVzZSB0aGlzIHZhbHVlIHVubGVzcyBleHBsaWNpdGx5IHNldC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBwYW4gQSB2YWx1ZSBvZiAtMS4wIGlzIGFsbCB0aGUgd2F5IGxlZnQgYW5kIDEuMCBpcyBhbGwgdGhlIHdheSByaWdodC5cbiAgICogQHJldHVybiB7SG93bGVyL051bWJlcn0gICAgIFNlbGYgb3IgY3VycmVudCBzdGVyZW8gcGFubmluZyB2YWx1ZS5cbiAgICovXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUuc3RlcmVvID0gZnVuY3Rpb24ocGFuKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLmN0eCB8fCAhc2VsZi5jdHgubGlzdGVuZXIpIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIExvb3AgdGhyb3VnaCBhbGwgSG93bHMgYW5kIHVwZGF0ZSB0aGVpciBzdGVyZW8gcGFubmluZy5cbiAgICBmb3IgKHZhciBpPXNlbGYuX2hvd2xzLmxlbmd0aC0xOyBpPj0wOyBpLS0pIHtcbiAgICAgIHNlbGYuX2hvd2xzW2ldLnN0ZXJlbyhwYW4pO1xuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBwb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIgaW4gM0QgY2FydGVzaWFuIHNwYWNlLiBTb3VuZHMgdXNpbmdcbiAgICogM0QgcG9zaXRpb24gd2lsbCBiZSByZWxhdGl2ZSB0byB0aGUgbGlzdGVuZXIncyBwb3NpdGlvbi5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4IFRoZSB4LXBvc2l0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5IFRoZSB5LXBvc2l0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6IFRoZSB6LXBvc2l0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHJldHVybiB7SG93bGVyL0FycmF5fSAgIFNlbGYgb3IgY3VycmVudCBsaXN0ZW5lciBwb3NpdGlvbi5cbiAgICovXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUucG9zID0gZnVuY3Rpb24oeCwgeSwgeikge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5jdHggfHwgIXNlbGYuY3R4Lmxpc3RlbmVyKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gc2VsZi5fcG9zWzFdIDogeTtcbiAgICB6ID0gKHR5cGVvZiB6ICE9PSAnbnVtYmVyJykgPyBzZWxmLl9wb3NbMl0gOiB6O1xuXG4gICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgc2VsZi5fcG9zID0gW3gsIHksIHpdO1xuXG4gICAgICBpZiAodHlwZW9mIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25YLnNldFRhcmdldEF0VGltZShzZWxmLl9wb3NbMF0sIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWS5zZXRUYXJnZXRBdFRpbWUoc2VsZi5fcG9zWzFdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblouc2V0VGFyZ2V0QXRUaW1lKHNlbGYuX3Bvc1syXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnNldFBvc2l0aW9uKHNlbGYuX3Bvc1swXSwgc2VsZi5fcG9zWzFdLCBzZWxmLl9wb3NbMl0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICByZXR1cm4gc2VsZi5fcG9zO1xuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBkaXJlY3Rpb24gdGhlIGxpc3RlbmVyIGlzIHBvaW50aW5nIGluIHRoZSAzRCBjYXJ0ZXNpYW4gc3BhY2UuXG4gICAqIEEgZnJvbnQgYW5kIHVwIHZlY3RvciBtdXN0IGJlIHByb3ZpZGVkLiBUaGUgZnJvbnQgaXMgdGhlIGRpcmVjdGlvbiB0aGVcbiAgICogZmFjZSBvZiB0aGUgbGlzdGVuZXIgaXMgcG9pbnRpbmcsIGFuZCB1cCBpcyB0aGUgZGlyZWN0aW9uIHRoZSB0b3Agb2YgdGhlXG4gICAqIGxpc3RlbmVyIGlzIHBvaW50aW5nLiBUaHVzLCB0aGVzZSB2YWx1ZXMgYXJlIGV4cGVjdGVkIHRvIGJlIGF0IHJpZ2h0IGFuZ2xlc1xuICAgKiBmcm9tIGVhY2ggb3RoZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgIFRoZSB4LW9yaWVudGF0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICAgVGhlIHktb3JpZW50YXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogICBUaGUgei1vcmllbnRhdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geFVwIFRoZSB4LW9yaWVudGF0aW9uIG9mIHRoZSB0b3Agb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHlVcCBUaGUgeS1vcmllbnRhdGlvbiBvZiB0aGUgdG9wIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6VXAgVGhlIHotb3JpZW50YXRpb24gb2YgdGhlIHRvcCBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEByZXR1cm4ge0hvd2xlci9BcnJheX0gICAgIFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBvcmllbnRhdGlvbiB2ZWN0b3JzLlxuICAgKi9cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5vcmllbnRhdGlvbiA9IGZ1bmN0aW9uKHgsIHksIHosIHhVcCwgeVVwLCB6VXApIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuY3R4IHx8ICFzZWxmLmN0eC5saXN0ZW5lcikge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHZhciBvciA9IHNlbGYuX29yaWVudGF0aW9uO1xuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IG9yWzFdIDogeTtcbiAgICB6ID0gKHR5cGVvZiB6ICE9PSAnbnVtYmVyJykgPyBvclsyXSA6IHo7XG4gICAgeFVwID0gKHR5cGVvZiB4VXAgIT09ICdudW1iZXInKSA/IG9yWzNdIDogeFVwO1xuICAgIHlVcCA9ICh0eXBlb2YgeVVwICE9PSAnbnVtYmVyJykgPyBvcls0XSA6IHlVcDtcbiAgICB6VXAgPSAodHlwZW9mIHpVcCAhPT0gJ251bWJlcicpID8gb3JbNV0gOiB6VXA7XG5cbiAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IFt4LCB5LCB6LCB4VXAsIHlVcCwgelVwXTtcblxuICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFguc2V0VGFyZ2V0QXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRZLnNldFRhcmdldEF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWi5zZXRUYXJnZXRBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIudXBYLnNldFRhcmdldEF0VGltZSh4VXAsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnVwWS5zZXRUYXJnZXRBdFRpbWUoeVVwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci51cFouc2V0VGFyZ2V0QXRUaW1lKHpVcCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnNldE9yaWVudGF0aW9uKHgsIHksIHosIHhVcCwgeVVwLCB6VXApO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICByZXR1cm4gb3I7XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqIEdyb3VwIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIEFkZCBuZXcgcHJvcGVydGllcyB0byB0aGUgY29yZSBpbml0LlxuICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gX3N1cGVyIENvcmUgaW5pdCBtZXRob2QuXG4gICAqIEByZXR1cm4ge0hvd2x9XG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5pbml0ID0gKGZ1bmN0aW9uKF9zdXBlcikge1xuICAgIHJldHVybiBmdW5jdGlvbihvKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFNldHVwIHVzZXItZGVmaW5lZCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IG8ub3JpZW50YXRpb24gfHwgWzEsIDAsIDBdO1xuICAgICAgc2VsZi5fc3RlcmVvID0gby5zdGVyZW8gfHwgbnVsbDtcbiAgICAgIHNlbGYuX3BvcyA9IG8ucG9zIHx8IG51bGw7XG4gICAgICBzZWxmLl9wYW5uZXJBdHRyID0ge1xuICAgICAgICBjb25lSW5uZXJBbmdsZTogdHlwZW9mIG8uY29uZUlubmVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5jb25lSW5uZXJBbmdsZSA6IDM2MCxcbiAgICAgICAgY29uZU91dGVyQW5nbGU6IHR5cGVvZiBvLmNvbmVPdXRlckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyQW5nbGUgOiAzNjAsXG4gICAgICAgIGNvbmVPdXRlckdhaW46IHR5cGVvZiBvLmNvbmVPdXRlckdhaW4gIT09ICd1bmRlZmluZWQnID8gby5jb25lT3V0ZXJHYWluIDogMCxcbiAgICAgICAgZGlzdGFuY2VNb2RlbDogdHlwZW9mIG8uZGlzdGFuY2VNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLmRpc3RhbmNlTW9kZWwgOiAnaW52ZXJzZScsXG4gICAgICAgIG1heERpc3RhbmNlOiB0eXBlb2Ygby5tYXhEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLm1heERpc3RhbmNlIDogMTAwMDAsXG4gICAgICAgIHBhbm5pbmdNb2RlbDogdHlwZW9mIG8ucGFubmluZ01vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmluZ01vZGVsIDogJ0hSVEYnLFxuICAgICAgICByZWZEaXN0YW5jZTogdHlwZW9mIG8ucmVmRGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5yZWZEaXN0YW5jZSA6IDEsXG4gICAgICAgIHJvbGxvZmZGYWN0b3I6IHR5cGVvZiBvLnJvbGxvZmZGYWN0b3IgIT09ICd1bmRlZmluZWQnID8gby5yb2xsb2ZmRmFjdG9yIDogMVxuICAgICAgfTtcblxuICAgICAgLy8gU2V0dXAgZXZlbnQgbGlzdGVuZXJzLlxuICAgICAgc2VsZi5fb25zdGVyZW8gPSBvLm9uc3RlcmVvID8gW3tmbjogby5vbnN0ZXJlb31dIDogW107XG4gICAgICBzZWxmLl9vbnBvcyA9IG8ub25wb3MgPyBbe2ZuOiBvLm9ucG9zfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ub3JpZW50YXRpb24gPSBvLm9ub3JpZW50YXRpb24gPyBbe2ZuOiBvLm9ub3JpZW50YXRpb259XSA6IFtdO1xuXG4gICAgICAvLyBDb21wbGV0ZSBpbml0aWxpemF0aW9uIHdpdGggaG93bGVyLmpzIGNvcmUncyBpbml0IGZ1bmN0aW9uLlxuICAgICAgcmV0dXJuIF9zdXBlci5jYWxsKHRoaXMsIG8pO1xuICAgIH07XG4gIH0pKEhvd2wucHJvdG90eXBlLmluaXQpO1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBzdGVyZW8gcGFubmluZyBvZiB0aGUgYXVkaW8gc291cmNlIGZvciB0aGlzIHNvdW5kIG9yIGFsbCBpbiB0aGUgZ3JvdXAuXG4gICAqIEBwYXJhbSAge051bWJlcn0gcGFuICBBIHZhbHVlIG9mIC0xLjAgaXMgYWxsIHRoZSB3YXkgbGVmdCBhbmQgMS4wIGlzIGFsbCB0aGUgd2F5IHJpZ2h0LlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIChvcHRpb25hbCkgVGhlIHNvdW5kIElELiBJZiBub25lIGlzIHBhc3NlZCwgYWxsIGluIGdyb3VwIHdpbGwgYmUgdXBkYXRlZC5cbiAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9ICAgIFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBzdGVyZW8gcGFubmluZyB2YWx1ZS5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLnN0ZXJlbyA9IGZ1bmN0aW9uKHBhbiwgaWQpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBzdGVyZW8gcGFuIHdoZW4gY2FwYWJsZS5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgZXZlbnQ6ICdzdGVyZW8nLFxuICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYuc3RlcmVvKHBhbiwgaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgZm9yIFBhbm5lclN0ZXJlb05vZGUgc3VwcG9ydCBhbmQgZmFsbGJhY2sgdG8gUGFubmVyTm9kZSBpZiBpdCBkb2Vzbid0IGV4aXN0LlxuICAgIHZhciBwYW5uZXJUeXBlID0gKHR5cGVvZiBIb3dsZXIuY3R4LmNyZWF0ZVN0ZXJlb1Bhbm5lciA9PT0gJ3VuZGVmaW5lZCcpID8gJ3NwYXRpYWwnIDogJ3N0ZXJlbyc7XG5cbiAgICAvLyBTZXR1cCB0aGUgZ3JvdXAncyBzdGVyZW8gcGFubmluZyBpZiBubyBJRCBpcyBwYXNzZWQuXG4gICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIC8vIFJldHVybiB0aGUgZ3JvdXAncyBzdGVyZW8gcGFubmluZyBpZiBubyBwYXJhbWV0ZXJzIGFyZSBwYXNzZWQuXG4gICAgICBpZiAodHlwZW9mIHBhbiA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgc2VsZi5fc3RlcmVvID0gcGFuO1xuICAgICAgICBzZWxmLl9wb3MgPSBbcGFuLCAwLCAwXTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiBzZWxmLl9zdGVyZW87XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hhbmdlIHRoZSBzdHJlbyBwYW5uaW5nIG9mIG9uZSBvciBhbGwgc291bmRzIGluIGdyb3VwLlxuICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBwYW4gPT09ICdudW1iZXInKSB7XG4gICAgICAgICAgc291bmQuX3N0ZXJlbyA9IHBhbjtcbiAgICAgICAgICBzb3VuZC5fcG9zID0gW3BhbiwgMCwgMF07XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIC8vIElmIHdlIGFyZSBmYWxsaW5nIGJhY2ssIG1ha2Ugc3VyZSB0aGUgcGFubmluZ01vZGVsIGlzIGVxdWFscG93ZXIuXG4gICAgICAgICAgICBzb3VuZC5fcGFubmVyQXR0ci5wYW5uaW5nTW9kZWwgPSAnZXF1YWxwb3dlcic7XG5cbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgcGFubmVyIHNldHVwIGFuZCBjcmVhdGUgYSBuZXcgb25lIGlmIG5vdC5cbiAgICAgICAgICAgIGlmICghc291bmQuX3Bhbm5lciB8fCAhc291bmQuX3Bhbm5lci5wYW4pIHtcbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsIHBhbm5lclR5cGUpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAocGFubmVyVHlwZSA9PT0gJ3NwYXRpYWwnKSB7XG4gICAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblguc2V0VmFsdWVBdFRpbWUocGFuLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWS5zZXRWYWx1ZUF0VGltZSgwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWi5zZXRWYWx1ZUF0VGltZSgwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldFBvc2l0aW9uKHBhbiwgMCwgMCk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucGFuLnNldFZhbHVlQXRUaW1lKHBhbiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgnc3RlcmVvJywgc291bmQuX2lkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc291bmQuX3N0ZXJlbztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSAzRCBzcGF0aWFsIHBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UgZm9yIHRoaXMgc291bmQgb3IgZ3JvdXAgcmVsYXRpdmUgdG8gdGhlIGdsb2JhbCBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4ICBUaGUgeC1wb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHkgIFRoZSB5LXBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiAgVGhlIHotcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAob3B0aW9uYWwpIFRoZSBzb3VuZCBJRC4gSWYgbm9uZSBpcyBwYXNzZWQsIGFsbCBpbiBncm91cCB3aWxsIGJlIHVwZGF0ZWQuXG4gICAqIEByZXR1cm4ge0hvd2wvQXJyYXl9ICAgIFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCAzRCBzcGF0aWFsIHBvc2l0aW9uOiBbeCwgeSwgel0uXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5wb3MgPSBmdW5jdGlvbih4LCB5LCB6LCBpZCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHBvc2l0aW9uIHdoZW4gY2FwYWJsZS5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgZXZlbnQ6ICdwb3MnLFxuICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYucG9zKHgsIHksIHosIGlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyAwIDogeTtcbiAgICB6ID0gKHR5cGVvZiB6ICE9PSAnbnVtYmVyJykgPyAtMC41IDogejtcblxuICAgIC8vIFNldHVwIHRoZSBncm91cCdzIHNwYXRpYWwgcG9zaXRpb24gaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3BhdGlhbCBwb3NpdGlvbiBpZiBubyBwYXJhbWV0ZXJzIGFyZSBwYXNzZWQuXG4gICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX3BvcyA9IFt4LCB5LCB6XTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiBzZWxmLl9wb3M7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hhbmdlIHRoZSBzcGF0aWFsIHBvc2l0aW9uIG9mIG9uZSBvciBhbGwgc291bmRzIGluIGdyb3VwLlxuICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHNvdW5kLl9wb3MgPSBbeCwgeSwgel07XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgcGFubmVyIHNldHVwIGFuZCBjcmVhdGUgYSBuZXcgb25lIGlmIG5vdC5cbiAgICAgICAgICAgIGlmICghc291bmQuX3Bhbm5lciB8fCBzb3VuZC5fcGFubmVyLnBhbikge1xuICAgICAgICAgICAgICBzZXR1cFBhbm5lcihzb3VuZCwgJ3NwYXRpYWwnKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblguc2V0VmFsdWVBdFRpbWUoeCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25ZLnNldFZhbHVlQXRUaW1lKHksIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWi5zZXRWYWx1ZUF0VGltZSh6LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0UG9zaXRpb24oeCwgeSwgeik7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgncG9zJywgc291bmQuX2lkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc291bmQuX3BvcztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBkaXJlY3Rpb24gdGhlIGF1ZGlvIHNvdXJjZSBpcyBwb2ludGluZyBpbiB0aGUgM0QgY2FydGVzaWFuIGNvb3JkaW5hdGVcbiAgICogc3BhY2UuIERlcGVuZGluZyBvbiBob3cgZGlyZWN0aW9uIHRoZSBzb3VuZCBpcywgYmFzZWQgb24gdGhlIGBjb25lYCBhdHRyaWJ1dGVzLFxuICAgKiBhIHNvdW5kIHBvaW50aW5nIGF3YXkgZnJvbSB0aGUgbGlzdGVuZXIgY2FuIGJlIHF1aWV0IG9yIHNpbGVudC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4ICBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHkgIFRoZSB5LW9yaWVudGF0aW9uIG9mIHRoZSBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiAgVGhlIHotb3JpZW50YXRpb24gb2YgdGhlIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAob3B0aW9uYWwpIFRoZSBzb3VuZCBJRC4gSWYgbm9uZSBpcyBwYXNzZWQsIGFsbCBpbiBncm91cCB3aWxsIGJlIHVwZGF0ZWQuXG4gICAqIEByZXR1cm4ge0hvd2wvQXJyYXl9ICAgIFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCAzRCBzcGF0aWFsIG9yaWVudGF0aW9uOiBbeCwgeSwgel0uXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5vcmllbnRhdGlvbiA9IGZ1bmN0aW9uKHgsIHksIHosIGlkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugb3JpZW50YXRpb24gd2hlbiBjYXBhYmxlLlxuICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICBldmVudDogJ29yaWVudGF0aW9uJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLm9yaWVudGF0aW9uKHgsIHksIHosIGlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyBzZWxmLl9vcmllbnRhdGlvblsxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gc2VsZi5fb3JpZW50YXRpb25bMl0gOiB6O1xuXG4gICAgLy8gU2V0dXAgdGhlIGdyb3VwJ3Mgc3BhdGlhbCBvcmllbnRhdGlvbiBpZiBubyBJRCBpcyBwYXNzZWQuXG4gICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIC8vIFJldHVybiB0aGUgZ3JvdXAncyBzcGF0aWFsIG9yaWVudGF0aW9uIGlmIG5vIHBhcmFtZXRlcnMgYXJlIHBhc3NlZC5cbiAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBbeCwgeSwgel07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fb3JpZW50YXRpb247XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hhbmdlIHRoZSBzcGF0aWFsIG9yaWVudGF0aW9uIG9mIG9uZSBvciBhbGwgc291bmRzIGluIGdyb3VwLlxuICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHNvdW5kLl9vcmllbnRhdGlvbiA9IFt4LCB5LCB6XTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSBwYW5uZXIgc2V0dXAgYW5kIGNyZWF0ZSBhIG5ldyBvbmUgaWYgbm90LlxuICAgICAgICAgICAgaWYgKCFzb3VuZC5fcGFubmVyKSB7XG4gICAgICAgICAgICAgIC8vIE1ha2Ugc3VyZSB3ZSBoYXZlIGEgcG9zaXRpb24gdG8gc2V0dXAgdGhlIG5vZGUgd2l0aC5cbiAgICAgICAgICAgICAgaWYgKCFzb3VuZC5fcG9zKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX3BvcyA9IHNlbGYuX3BvcyB8fCBbMCwgMCwgLTAuNV07XG4gICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICBzZXR1cFBhbm5lcihzb3VuZCwgJ3NwYXRpYWwnKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblguc2V0VmFsdWVBdFRpbWUoeCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25ZLnNldFZhbHVlQXRUaW1lKHksIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWi5zZXRWYWx1ZUF0VGltZSh6LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0T3JpZW50YXRpb24oeCwgeSwgeik7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgnb3JpZW50YXRpb24nLCBzb3VuZC5faWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzb3VuZC5fb3JpZW50YXRpb247XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgcGFubmVyIG5vZGUncyBhdHRyaWJ1dGVzIGZvciBhIHNvdW5kIG9yIGdyb3VwIG9mIHNvdW5kcy5cbiAgICogVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbCB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAqICAgcGFubmVyQXR0cigpIC0+IFJldHVybnMgdGhlIGdyb3VwJ3MgdmFsdWVzLlxuICAgKiAgIHBhbm5lckF0dHIoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgdmFsdWVzLlxuICAgKiAgIHBhbm5lckF0dHIobykgLT4gU2V0J3MgdGhlIHZhbHVlcyBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICogICBwYW5uZXJBdHRyKG8sIGlkKSAtPiBTZXQncyB0aGUgdmFsdWVzIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICpcbiAgICogICBBdHRyaWJ1dGVzOlxuICAgKiAgICAgY29uZUlubmVyQW5nbGUgLSAoMzYwIGJ5IGRlZmF1bHQpIEEgcGFyYW1ldGVyIGZvciBkaXJlY3Rpb25hbCBhdWRpbyBzb3VyY2VzLCB0aGlzIGlzIGFuIGFuZ2xlLCBpbiBkZWdyZWVzLFxuICAgKiAgICAgICAgICAgICAgICAgICAgICBpbnNpZGUgb2Ygd2hpY2ggdGhlcmUgd2lsbCBiZSBubyB2b2x1bWUgcmVkdWN0aW9uLlxuICAgKiAgICAgY29uZU91dGVyQW5nbGUgLSAoMzYwIGJ5IGRlZmF1bHQpIEEgcGFyYW1ldGVyIGZvciBkaXJlY3Rpb25hbCBhdWRpbyBzb3VyY2VzLCB0aGlzIGlzIGFuIGFuZ2xlLCBpbiBkZWdyZWVzLFxuICAgKiAgICAgICAgICAgICAgICAgICAgICBvdXRzaWRlIG9mIHdoaWNoIHRoZSB2b2x1bWUgd2lsbCBiZSByZWR1Y2VkIHRvIGEgY29uc3RhbnQgdmFsdWUgb2YgYGNvbmVPdXRlckdhaW5gLlxuICAgKiAgICAgY29uZU91dGVyR2FpbiAtICgwIGJ5IGRlZmF1bHQpIEEgcGFyYW1ldGVyIGZvciBkaXJlY3Rpb25hbCBhdWRpbyBzb3VyY2VzLCB0aGlzIGlzIHRoZSBnYWluIG91dHNpZGUgb2YgdGhlXG4gICAqICAgICAgICAgICAgICAgICAgICAgYGNvbmVPdXRlckFuZ2xlYC4gSXQgaXMgYSBsaW5lYXIgdmFsdWUgaW4gdGhlIHJhbmdlIGBbMCwgMV1gLlxuICAgKiAgICAgZGlzdGFuY2VNb2RlbCAtICgnaW52ZXJzZScgYnkgZGVmYXVsdCkgRGV0ZXJtaW5lcyBhbGdvcml0aG0gdXNlZCB0byByZWR1Y2Ugdm9sdW1lIGFzIGF1ZGlvIG1vdmVzIGF3YXkgZnJvbVxuICAgKiAgICAgICAgICAgICAgICAgICAgIGxpc3RlbmVyLiBDYW4gYmUgYGxpbmVhcmAsIGBpbnZlcnNlYCBvciBgZXhwb25lbnRpYWwuXG4gICAqICAgICBtYXhEaXN0YW5jZSAtICgxMDAwMCBieSBkZWZhdWx0KSBUaGUgbWF4aW11bSBkaXN0YW5jZSBiZXR3ZWVuIHNvdXJjZSBhbmQgbGlzdGVuZXIsIGFmdGVyIHdoaWNoIHRoZSB2b2x1bWVcbiAgICogICAgICAgICAgICAgICAgICAgd2lsbCBub3QgYmUgcmVkdWNlZCBhbnkgZnVydGhlci5cbiAgICogICAgIHJlZkRpc3RhbmNlIC0gKDEgYnkgZGVmYXVsdCkgQSByZWZlcmVuY2UgZGlzdGFuY2UgZm9yIHJlZHVjaW5nIHZvbHVtZSBhcyBzb3VyY2UgbW92ZXMgZnVydGhlciBmcm9tIHRoZSBsaXN0ZW5lci5cbiAgICogICAgICAgICAgICAgICAgICAgVGhpcyBpcyBzaW1wbHkgYSB2YXJpYWJsZSBvZiB0aGUgZGlzdGFuY2UgbW9kZWwgYW5kIGhhcyBhIGRpZmZlcmVudCBlZmZlY3QgZGVwZW5kaW5nIG9uIHdoaWNoIG1vZGVsXG4gICAqICAgICAgICAgICAgICAgICAgIGlzIHVzZWQgYW5kIHRoZSBzY2FsZSBvZiB5b3VyIGNvb3JkaW5hdGVzLiBHZW5lcmFsbHksIHZvbHVtZSB3aWxsIGJlIGVxdWFsIHRvIDEgYXQgdGhpcyBkaXN0YW5jZS5cbiAgICogICAgIHJvbGxvZmZGYWN0b3IgLSAoMSBieSBkZWZhdWx0KSBIb3cgcXVpY2tseSB0aGUgdm9sdW1lIHJlZHVjZXMgYXMgc291cmNlIG1vdmVzIGZyb20gbGlzdGVuZXIuIFRoaXMgaXMgc2ltcGx5IGFcbiAgICogICAgICAgICAgICAgICAgICAgICB2YXJpYWJsZSBvZiB0aGUgZGlzdGFuY2UgbW9kZWwgYW5kIGNhbiBiZSBpbiB0aGUgcmFuZ2Ugb2YgYFswLCAxXWAgd2l0aCBgbGluZWFyYCBhbmQgYFswLCBcdTIyMUVdYFxuICAgKiAgICAgICAgICAgICAgICAgICAgIHdpdGggYGludmVyc2VgIGFuZCBgZXhwb25lbnRpYWxgLlxuICAgKiAgICAgcGFubmluZ01vZGVsIC0gKCdIUlRGJyBieSBkZWZhdWx0KSBEZXRlcm1pbmVzIHdoaWNoIHNwYXRpYWxpemF0aW9uIGFsZ29yaXRobSBpcyB1c2VkIHRvIHBvc2l0aW9uIGF1ZGlvLlxuICAgKiAgICAgICAgICAgICAgICAgICAgIENhbiBiZSBgSFJURmAgb3IgYGVxdWFscG93ZXJgLlxuICAgKlxuICAgKiBAcmV0dXJuIHtIb3dsL09iamVjdH0gUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgcGFubmVyIGF0dHJpYnV0ZXMuXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5wYW5uZXJBdHRyID0gZnVuY3Rpb24oKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgIHZhciBvLCBpZCwgc291bmQ7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3MgcGFubmVyIGF0dHJpYnV0ZSB2YWx1ZXMuXG4gICAgICByZXR1cm4gc2VsZi5fcGFubmVyQXR0cjtcbiAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICBpZiAodHlwZW9mIGFyZ3NbMF0gPT09ICdvYmplY3QnKSB7XG4gICAgICAgIG8gPSBhcmdzWzBdO1xuXG4gICAgICAgIC8vIFNldCB0aGUgZ3JvdSdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIGlmICghby5wYW5uZXJBdHRyKSB7XG4gICAgICAgICAgICBvLnBhbm5lckF0dHIgPSB7XG4gICAgICAgICAgICAgIGNvbmVJbm5lckFuZ2xlOiBvLmNvbmVJbm5lckFuZ2xlLFxuICAgICAgICAgICAgICBjb25lT3V0ZXJBbmdsZTogby5jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICAgICAgY29uZU91dGVyR2Fpbjogby5jb25lT3V0ZXJHYWluLFxuICAgICAgICAgICAgICBkaXN0YW5jZU1vZGVsOiBvLmRpc3RhbmNlTW9kZWwsXG4gICAgICAgICAgICAgIG1heERpc3RhbmNlOiBvLm1heERpc3RhbmNlLFxuICAgICAgICAgICAgICByZWZEaXN0YW5jZTogby5yZWZEaXN0YW5jZSxcbiAgICAgICAgICAgICAgcm9sbG9mZkZhY3Rvcjogby5yb2xsb2ZmRmFjdG9yLFxuICAgICAgICAgICAgICBwYW5uaW5nTW9kZWw6IG8ucGFubmluZ01vZGVsXG4gICAgICAgICAgICB9O1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSB7XG4gICAgICAgICAgICBjb25lSW5uZXJBbmdsZTogdHlwZW9mIG8ucGFubmVyQXR0ci5jb25lSW5uZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZUlubmVyQW5nbGUgOiBzZWxmLl9jb25lSW5uZXJBbmdsZSxcbiAgICAgICAgICAgIGNvbmVPdXRlckFuZ2xlOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmNvbmVPdXRlckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZSA6IHNlbGYuX2NvbmVPdXRlckFuZ2xlLFxuICAgICAgICAgICAgY29uZU91dGVyR2FpbjogdHlwZW9mIG8ucGFubmVyQXR0ci5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5jb25lT3V0ZXJHYWluIDogc2VsZi5fY29uZU91dGVyR2FpbixcbiAgICAgICAgICAgIGRpc3RhbmNlTW9kZWw6IHR5cGVvZiBvLnBhbm5lckF0dHIuZGlzdGFuY2VNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuZGlzdGFuY2VNb2RlbCA6IHNlbGYuX2Rpc3RhbmNlTW9kZWwsXG4gICAgICAgICAgICBtYXhEaXN0YW5jZTogdHlwZW9mIG8ucGFubmVyQXR0ci5tYXhEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIubWF4RGlzdGFuY2UgOiBzZWxmLl9tYXhEaXN0YW5jZSxcbiAgICAgICAgICAgIHJlZkRpc3RhbmNlOiB0eXBlb2Ygby5wYW5uZXJBdHRyLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5yZWZEaXN0YW5jZSA6IHNlbGYuX3JlZkRpc3RhbmNlLFxuICAgICAgICAgICAgcm9sbG9mZkZhY3RvcjogdHlwZW9mIG8ucGFubmVyQXR0ci5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5yb2xsb2ZmRmFjdG9yIDogc2VsZi5fcm9sbG9mZkZhY3RvcixcbiAgICAgICAgICAgIHBhbm5pbmdNb2RlbDogdHlwZW9mIG8ucGFubmVyQXR0ci5wYW5uaW5nTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbCA6IHNlbGYuX3Bhbm5pbmdNb2RlbFxuICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFJldHVybiB0aGlzIHNvdW5kJ3MgcGFubmVyIGF0dHJpYnV0ZSB2YWx1ZXMuXG4gICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKHBhcnNlSW50KGFyZ3NbMF0sIDEwKSk7XG4gICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl9wYW5uZXJBdHRyIDogc2VsZi5fcGFubmVyQXR0cjtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAyKSB7XG4gICAgICBvID0gYXJnc1swXTtcbiAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSB0aGUgdmFsdWVzIG9mIHRoZSBzcGVjaWZpZWQgc291bmRzLlxuICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIC8vIE1lcmdlIHRoZSBuZXcgdmFsdWVzIGludG8gdGhlIHNvdW5kLlxuICAgICAgICB2YXIgcGEgPSBzb3VuZC5fcGFubmVyQXR0cjtcbiAgICAgICAgcGEgPSB7XG4gICAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLmNvbmVJbm5lckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZUlubmVyQW5nbGUgOiBwYS5jb25lSW5uZXJBbmdsZSxcbiAgICAgICAgICBjb25lT3V0ZXJBbmdsZTogdHlwZW9mIG8uY29uZU91dGVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5jb25lT3V0ZXJBbmdsZSA6IHBhLmNvbmVPdXRlckFuZ2xlLFxuICAgICAgICAgIGNvbmVPdXRlckdhaW46IHR5cGVvZiBvLmNvbmVPdXRlckdhaW4gIT09ICd1bmRlZmluZWQnID8gby5jb25lT3V0ZXJHYWluIDogcGEuY29uZU91dGVyR2FpbixcbiAgICAgICAgICBkaXN0YW5jZU1vZGVsOiB0eXBlb2Ygby5kaXN0YW5jZU1vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8uZGlzdGFuY2VNb2RlbCA6IHBhLmRpc3RhbmNlTW9kZWwsXG4gICAgICAgICAgbWF4RGlzdGFuY2U6IHR5cGVvZiBvLm1heERpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ubWF4RGlzdGFuY2UgOiBwYS5tYXhEaXN0YW5jZSxcbiAgICAgICAgICByZWZEaXN0YW5jZTogdHlwZW9mIG8ucmVmRGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5yZWZEaXN0YW5jZSA6IHBhLnJlZkRpc3RhbmNlLFxuICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IHR5cGVvZiBvLnJvbGxvZmZGYWN0b3IgIT09ICd1bmRlZmluZWQnID8gby5yb2xsb2ZmRmFjdG9yIDogcGEucm9sbG9mZkZhY3RvcixcbiAgICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5pbmdNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5pbmdNb2RlbCA6IHBhLnBhbm5pbmdNb2RlbFxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIENyZWF0ZSBhIG5ldyBwYW5uZXIgbm9kZSBpZiBvbmUgZG9lc24ndCBhbHJlYWR5IGV4aXN0LlxuICAgICAgICB2YXIgcGFubmVyID0gc291bmQuX3Bhbm5lcjtcbiAgICAgICAgaWYgKCFwYW5uZXIpIHtcbiAgICAgICAgICAvLyBNYWtlIHN1cmUgd2UgaGF2ZSBhIHBvc2l0aW9uIHRvIHNldHVwIHRoZSBub2RlIHdpdGguXG4gICAgICAgICAgaWYgKCFzb3VuZC5fcG9zKSB7XG4gICAgICAgICAgICBzb3VuZC5fcG9zID0gc2VsZi5fcG9zIHx8IFswLCAwLCAtMC41XTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBDcmVhdGUgYSBuZXcgcGFubmVyIG5vZGUuXG4gICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgcGFubmVyID0gc291bmQuX3Bhbm5lclxuICAgICAgICB9XG5cbiAgICAgICAgLy8gVXBkYXRlIHRoZSBwYW5uZXIgdmFsdWVzIG9yIGNyZWF0ZSBhIG5ldyBwYW5uZXIgaWYgbm9uZSBleGlzdHMuXG4gICAgICAgIHBhbm5lci5jb25lSW5uZXJBbmdsZSA9IHBhLmNvbmVJbm5lckFuZ2xlO1xuICAgICAgICBwYW5uZXIuY29uZU91dGVyQW5nbGUgPSBwYS5jb25lT3V0ZXJBbmdsZTtcbiAgICAgICAgcGFubmVyLmNvbmVPdXRlckdhaW4gPSBwYS5jb25lT3V0ZXJHYWluO1xuICAgICAgICBwYW5uZXIuZGlzdGFuY2VNb2RlbCA9IHBhLmRpc3RhbmNlTW9kZWw7XG4gICAgICAgIHBhbm5lci5tYXhEaXN0YW5jZSA9IHBhLm1heERpc3RhbmNlO1xuICAgICAgICBwYW5uZXIucmVmRGlzdGFuY2UgPSBwYS5yZWZEaXN0YW5jZTtcbiAgICAgICAgcGFubmVyLnJvbGxvZmZGYWN0b3IgPSBwYS5yb2xsb2ZmRmFjdG9yO1xuICAgICAgICBwYW5uZXIucGFubmluZ01vZGVsID0gcGEucGFubmluZ01vZGVsO1xuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKiBTaW5nbGUgU291bmQgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQWRkIG5ldyBwcm9wZXJ0aWVzIHRvIHRoZSBjb3JlIFNvdW5kIGluaXQuXG4gICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBfc3VwZXIgQ29yZSBTb3VuZCBpbml0IG1ldGhvZC5cbiAgICogQHJldHVybiB7U291bmR9XG4gICAqL1xuICBTb3VuZC5wcm90b3R5cGUuaW5pdCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBTZXR1cCB1c2VyLWRlZmluZWQgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBwYXJlbnQuX29yaWVudGF0aW9uO1xuICAgICAgc2VsZi5fc3RlcmVvID0gcGFyZW50Ll9zdGVyZW87XG4gICAgICBzZWxmLl9wb3MgPSBwYXJlbnQuX3BvcztcbiAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSBwYXJlbnQuX3Bhbm5lckF0dHI7XG5cbiAgICAgIC8vIENvbXBsZXRlIGluaXRpbGl6YXRpb24gd2l0aCBob3dsZXIuanMgY29yZSBTb3VuZCdzIGluaXQgZnVuY3Rpb24uXG4gICAgICBfc3VwZXIuY2FsbCh0aGlzKTtcblxuICAgICAgLy8gSWYgYSBzdGVyZW8gb3IgcG9zaXRpb24gd2FzIHNwZWNpZmllZCwgc2V0IGl0IHVwLlxuICAgICAgaWYgKHNlbGYuX3N0ZXJlbykge1xuICAgICAgICBwYXJlbnQuc3RlcmVvKHNlbGYuX3N0ZXJlbyk7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuX3Bvcykge1xuICAgICAgICBwYXJlbnQucG9zKHNlbGYuX3Bvc1swXSwgc2VsZi5fcG9zWzFdLCBzZWxmLl9wb3NbMl0sIHNlbGYuX2lkKTtcbiAgICAgIH1cbiAgICB9O1xuICB9KShTb3VuZC5wcm90b3R5cGUuaW5pdCk7XG5cbiAgLyoqXG4gICAqIE92ZXJyaWRlIHRoZSBTb3VuZC5yZXNldCBtZXRob2QgdG8gY2xlYW4gdXAgcHJvcGVydGllcyBmcm9tIHRoZSBzcGF0aWFsIHBsdWdpbi5cbiAgICogQHBhcmFtICB7RnVuY3Rpb259IF9zdXBlciBTb3VuZCByZXNldCBtZXRob2QuXG4gICAqIEByZXR1cm4ge1NvdW5kfVxuICAgKi9cbiAgU291bmQucHJvdG90eXBlLnJlc2V0ID0gKGZ1bmN0aW9uKF9zdXBlcikge1xuICAgIHJldHVybiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJlc2V0IGFsbCBzcGF0aWFsIHBsdWdpbiBwcm9wZXJ0aWVzIG9uIHRoaXMgc291bmQuXG4gICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IHBhcmVudC5fb3JpZW50YXRpb247XG4gICAgICBzZWxmLl9zdGVyZW8gPSBwYXJlbnQuX3N0ZXJlbztcbiAgICAgIHNlbGYuX3BvcyA9IHBhcmVudC5fcG9zO1xuICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHBhcmVudC5fcGFubmVyQXR0cjtcblxuICAgICAgLy8gSWYgYSBzdGVyZW8gb3IgcG9zaXRpb24gd2FzIHNwZWNpZmllZCwgc2V0IGl0IHVwLlxuICAgICAgaWYgKHNlbGYuX3N0ZXJlbykge1xuICAgICAgICBwYXJlbnQuc3RlcmVvKHNlbGYuX3N0ZXJlbyk7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuX3Bvcykge1xuICAgICAgICBwYXJlbnQucG9zKHNlbGYuX3Bvc1swXSwgc2VsZi5fcG9zWzFdLCBzZWxmLl9wb3NbMl0sIHNlbGYuX2lkKTtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5fcGFubmVyKSB7XG4gICAgICAgIC8vIERpc2Nvbm5lY3QgdGhlIHBhbm5lci5cbiAgICAgICAgc2VsZi5fcGFubmVyLmRpc2Nvbm5lY3QoMCk7XG4gICAgICAgIHNlbGYuX3Bhbm5lciA9IHVuZGVmaW5lZDtcbiAgICAgICAgcGFyZW50Ll9yZWZyZXNoQnVmZmVyKHNlbGYpO1xuICAgICAgfVxuXG4gICAgICAvLyBDb21wbGV0ZSByZXNldHRpbmcgb2YgdGhlIHNvdW5kLlxuICAgICAgcmV0dXJuIF9zdXBlci5jYWxsKHRoaXMpO1xuICAgIH07XG4gIH0pKFNvdW5kLnByb3RvdHlwZS5yZXNldCk7XG5cbiAgLyoqIEhlbHBlciBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBDcmVhdGUgYSBuZXcgcGFubmVyIG5vZGUgYW5kIHNhdmUgaXQgb24gdGhlIHNvdW5kLlxuICAgKiBAcGFyYW0gIHtTb3VuZH0gc291bmQgU3BlY2lmaWMgc291bmQgdG8gc2V0dXAgcGFubmluZyBvbi5cbiAgICogQHBhcmFtIHtTdHJpbmd9IHR5cGUgVHlwZSBvZiBwYW5uZXIgdG8gY3JlYXRlOiAnc3RlcmVvJyBvciAnc3BhdGlhbCcuXG4gICAqL1xuICB2YXIgc2V0dXBQYW5uZXIgPSBmdW5jdGlvbihzb3VuZCwgdHlwZSkge1xuICAgIHR5cGUgPSB0eXBlIHx8ICdzcGF0aWFsJztcblxuICAgIC8vIENyZWF0ZSB0aGUgbmV3IHBhbm5lciBub2RlLlxuICAgIGlmICh0eXBlID09PSAnc3BhdGlhbCcpIHtcbiAgICAgIHNvdW5kLl9wYW5uZXIgPSBIb3dsZXIuY3R4LmNyZWF0ZVBhbm5lcigpO1xuICAgICAgc291bmQuX3Bhbm5lci5jb25lSW5uZXJBbmdsZSA9IHNvdW5kLl9wYW5uZXJBdHRyLmNvbmVJbm5lckFuZ2xlO1xuICAgICAgc291bmQuX3Bhbm5lci5jb25lT3V0ZXJBbmdsZSA9IHNvdW5kLl9wYW5uZXJBdHRyLmNvbmVPdXRlckFuZ2xlO1xuICAgICAgc291bmQuX3Bhbm5lci5jb25lT3V0ZXJHYWluID0gc291bmQuX3Bhbm5lckF0dHIuY29uZU91dGVyR2FpbjtcbiAgICAgIHNvdW5kLl9wYW5uZXIuZGlzdGFuY2VNb2RlbCA9IHNvdW5kLl9wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWw7XG4gICAgICBzb3VuZC5fcGFubmVyLm1heERpc3RhbmNlID0gc291bmQuX3Bhbm5lckF0dHIubWF4RGlzdGFuY2U7XG4gICAgICBzb3VuZC5fcGFubmVyLnJlZkRpc3RhbmNlID0gc291bmQuX3Bhbm5lckF0dHIucmVmRGlzdGFuY2U7XG4gICAgICBzb3VuZC5fcGFubmVyLnJvbGxvZmZGYWN0b3IgPSBzb3VuZC5fcGFubmVyQXR0ci5yb2xsb2ZmRmFjdG9yO1xuICAgICAgc291bmQuX3Bhbm5lci5wYW5uaW5nTW9kZWwgPSBzb3VuZC5fcGFubmVyQXR0ci5wYW5uaW5nTW9kZWw7XG5cbiAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9wb3NbMF0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWS5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcG9zWzFdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoc291bmQuX3Bvc1syXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZC5fcGFubmVyLnNldFBvc2l0aW9uKHNvdW5kLl9wb3NbMF0sIHNvdW5kLl9wb3NbMV0sIHNvdW5kLl9wb3NbMl0pO1xuICAgICAgfVxuXG4gICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWC5zZXRWYWx1ZUF0VGltZShzb3VuZC5fb3JpZW50YXRpb25bMF0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWS5zZXRWYWx1ZUF0VGltZShzb3VuZC5fb3JpZW50YXRpb25bMV0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWi5zZXRWYWx1ZUF0VGltZShzb3VuZC5fb3JpZW50YXRpb25bMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5zZXRPcmllbnRhdGlvbihzb3VuZC5fb3JpZW50YXRpb25bMF0sIHNvdW5kLl9vcmllbnRhdGlvblsxXSwgc291bmQuX29yaWVudGF0aW9uWzJdKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgc291bmQuX3Bhbm5lciA9IEhvd2xlci5jdHguY3JlYXRlU3RlcmVvUGFubmVyKCk7XG4gICAgICBzb3VuZC5fcGFubmVyLnBhbi5zZXRWYWx1ZUF0VGltZShzb3VuZC5fc3RlcmVvLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICB9XG5cbiAgICBzb3VuZC5fcGFubmVyLmNvbm5lY3Qoc291bmQuX25vZGUpO1xuXG4gICAgLy8gVXBkYXRlIHRoZSBjb25uZWN0aW9ucy5cbiAgICBpZiAoIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgIHNvdW5kLl9wYXJlbnQucGF1c2Uoc291bmQuX2lkLCB0cnVlKS5wbGF5KHNvdW5kLl9pZCwgdHJ1ZSk7XG4gICAgfVxuICB9O1xufSkoKTtcbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBHTFRGTG9hZGVyIH0gZnJvbSAndGhyZWUvYWRkb25zL2xvYWRlcnMvR0xURkxvYWRlci5qcyc7XG5pbXBvcnQgeyBBdWRpb01hbmFnZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENsaW1iZXJBbmltTW9kZSwgQ2xpbWJlclJpZyB9IGZyb20gJy4vY2xpbWJlcic7XG5pbXBvcnQgeyBTdW1taXRGaW5hbGVFZmZlY3RzIH0gZnJvbSAnLi9maW5hbGUnO1xuaW1wb3J0IHsgR2VtTW9sZU1hbmFnZXIgfSBmcm9tICcuL2dlbXMnO1xuaW1wb3J0IHsgSGF6YXJkTWFuYWdlciB9IGZyb20gJy4vaGF6YXJkcyc7XG5pbXBvcnQgeyBsb2FkQmVzdFJlY29yZHMsIGxvYWRDYW1lcmFNb2RlLCBzYXZlQmVzdFJlY29yZHMsIHNhdmVDYW1lcmFNb2RlLCBzZXRUb3VjaEdhbWVwYWRBY3RpdmUgfSBmcm9tICcuL3BsYXRmb3JtJztcbmltcG9ydCB7XG4gIEJlc3RSZWNvcmRzLFxuICBDYW1lcmFNb2RlLFxuICBDTElGRl9DT05TVEFOVFMsXG4gIERJRkZJQ1VMVElFUyxcbiAgRGlmZmljdWx0eUlkLFxuICBmb3JtYXRUaW1lLFxuICBHYW1lU2NyZWVuLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IGJ1aWxkV29ybGQsIFdvcmxkSGFuZGxlcyB9IGZyb20gJy4vd29ybGQnO1xuXG5jb25zdCBGSVhFRF9EVCA9IDEgLyA2MDtcbmNvbnN0IE1BWF9TVUJTVEVQUyA9IDQ7XG5cbmNsYXNzIFN1bW1pdFN0YXJHYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBwcml2YXRlIHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgcHJpdmF0ZSBjYW1lcmE6IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhO1xuICBwcml2YXRlIHRpbWVyID0gbmV3IFRIUkVFLlRpbWVyKCk7XG4gIHByaXZhdGUgYXVkaW8gPSBuZXcgQXVkaW9NYW5hZ2VyKCk7XG5cbiAgcHJpdmF0ZSB3b3JsZCE6IFdvcmxkSGFuZGxlcztcbiAgcHJpdmF0ZSBjbGltYmVyID0gbmV3IENsaW1iZXJSaWcoKTtcbiAgcHJpdmF0ZSBoYXphcmRzITogSGF6YXJkTWFuYWdlcjtcbiAgcHJpdmF0ZSBnZW1zITogR2VtTW9sZU1hbmFnZXI7XG4gIHByaXZhdGUgZmluYWxlITogU3VtbWl0RmluYWxlRWZmZWN0cztcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBkaWZmaWN1bHR5OiBEaWZmaWN1bHR5SWQgPSAnbm9ybWFsJztcbiAgcHJpdmF0ZSBjYW1lcmFNb2RlOiBDYW1lcmFNb2RlID0gJ2RlZmF1bHQnO1xuICBwcml2YXRlIGNhbWVyYVNuYXBOZWVkZWQgPSB0cnVlO1xuICBwcml2YXRlIGNhbWVyYVJvbGwgPSAwO1xuICBwcml2YXRlIGJlc3RSZWNvcmRzOiBCZXN0UmVjb3JkcyA9IHsgZWFzeTogbnVsbCwgbm9ybWFsOiBudWxsLCBoYXJkOiBudWxsIH07XG5cbiAgcHJpdmF0ZSBwbGF5ZXJYID0gMDtcbiAgcHJpdmF0ZSBwbGF5ZXJZID0gMDtcbiAgcHJpdmF0ZSBwbGF5ZXJaOiBudW1iZXIgPSBDTElGRl9DT05TVEFOVFMuUExBWUVSX1o7XG4gIHByaXZhdGUgdnggPSAwO1xuICBwcml2YXRlIHZ5ID0gMDtcbiAgcHJpdmF0ZSBsaXZlczogbnVtYmVyID0gQ0xJRkZfQ09OU1RBTlRTLk1BWF9MSVZFUztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgcnVuVGltZSA9IDA7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgYWNjdW11bGF0b3IgPSAwO1xuXG4gIC8vIERvZGdlICYgaGl0IGZlZWRiYWNrXG4gIHByaXZhdGUgZG9kZ2VUaW1lciA9IDA7XG4gIHByaXZhdGUgZG9kZ2VDb29sZG93biA9IDA7XG4gIHByaXZhdGUgZG9kZ2VEaXIgPSAwO1xuICBwcml2YXRlIGludnVsblRpbWVyID0gMDtcbiAgcHJpdmF0ZSBoaXRTdGFnZ2VyVGltZXIgPSAwO1xuICBwcml2YXRlIHNoYWtlVGltZXIgPSAwO1xuICBwcml2YXRlIGZhbGxWZWxZID0gMDtcbiAgcHJpdmF0ZSBmYWxsVmVsWiA9IDA7XG4gIHByaXZhdGUgZmFsbFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBwZWFrQWx0aXR1ZGUgPSAwO1xuICBwcml2YXRlIHN1bW1pdEVsYXBzZWQgPSAwO1xuXG4gIC8vIElucHV0IHN0YXRlXG4gIHByaXZhdGUga2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHByZXZHYW1lcGFkRG9kZ2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBoYXNHYW1lcGFkID0gZmFsc2U7XG4gIHByaXZhdGUgbmVlZHNQYXVzZVJlbmRlciA9IGZhbHNlO1xuXG4gIC8vIFByZS1hbGxvY2F0ZWQgdGVtcG9yYXJpZXMgJiBib3VuZCBjYWxsYmFja3MgKHplcm8gcGVyLWZyYW1lIGFsbG9jYXRpb25zKVxuICBwcml2YXRlIHJlYWRvbmx5IF90bXBDYW1UYXJnZXQgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9jYW1Mb29rQ3VycmVudCA9IG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuNzIsIDEuMjUpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9jYW1Mb29rVGFyZ2V0ID0gbmV3IFRIUkVFLlZlY3RvcjMoMCwgMC43MiwgMS4yNSk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX3RtcFByb2ogPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9pbnB1dFN0YXRlID0geyBpeDogMCwgaXk6IDAsIGRvZGdlUHJlc3NlZDogZmFsc2UgfTtcbiAgcHJpdmF0ZSByZWFkb25seSBfbm9vcCA9ICgpID0+IHt9O1xuICBwcml2YXRlIHJlYWRvbmx5IF9vbldhcm4gPSAoKSA9PiB0aGlzLmF1ZGlvLnBsYXkoJ3dhcm5pbmcnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfb25IaXQgPSAoKSA9PiB0aGlzLmFwcGx5Um9ja0hpdCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9vbk1vbGVQb3AgPSAoKSA9PiB0aGlzLmF1ZGlvLnBsYXkoJ21vbGVfcG9wJyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX29uR2VtQ29sbGVjdGVkID0gKGd4OiBudW1iZXIsIGd5OiBudW1iZXIsIHB0czogbnVtYmVyLCBjb2xIZXg6IG51bWJlcikgPT5cbiAgICB0aGlzLmhhbmRsZUdlbUNvbGxlY3RlZChneCwgZ3ksIHB0cywgY29sSGV4KTtcblxuICAvLyBDYWNoZWQgSFVEIHN0YXRlIHRvIGF2b2lkIHVubmVjZXNzYXJ5IERPTSBtdXRhdGlvbnNcbiAgcHJpdmF0ZSBsYXN0SHVkVGltZXIgPSAnJztcbiAgcHJpdmF0ZSBsYXN0SHVkQWx0ID0gJyc7XG4gIHByaXZhdGUgbGFzdEh1ZFBjdCA9IC0xO1xuICBwcml2YXRlIGxhc3RIdWRMaXZlcyA9IC0xO1xuICBwcml2YXRlIGxhc3RIdWRTY29yZSA9IC0xO1xuICBwcml2YXRlIGxhc3RIdWREb2RnZVJlYWR5OiBib29sZWFuIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2NvcmVCdW1wVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRhbWFnZUZsYXNoVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN1bW1pdEZsYXNoVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIC8vIERPTSBlbGVtZW50c1xuICBwcml2YXRlIGVsU2NyZWVuczogUmVjb3JkPHN0cmluZywgSFRNTEVsZW1lbnQ+O1xuICBwcml2YXRlIGVsSGVhcnRzOiBIVE1MRWxlbWVudFtdO1xuICBwcml2YXRlIGVsVGltZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQWx0aXR1ZGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2NvcmVQaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNjb3JlUG9wdXBzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbERpZmZMYWJlbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxEb2RnZVBpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQWx0RmlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxBbHRNYXJrZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsRGFtYWdlRmxhc2g6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU3VtbWl0Rmxhc2g6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5DYW1UaXRsZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5DYW1IdWQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsRHJvcE92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTG9hZGluZ092ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTG9hZGluZ1RleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQXZhdGFySW5wdXQ6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxBdmF0YXJTdGF0dXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuQXZhdGFyUmVzZXQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQXZhdGFyVG9hc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdEZXB0aCA9IDA7XG4gIHByaXZhdGUgaXNMb2FkaW5nQXZhdGFyID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSByZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIHJhZklkID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgVEhSRUUuV2ViR0xSZW5kZXJlcih7XG4gICAgICBjYW52YXM6IHRoaXMuY2FudmFzLFxuICAgICAgYW50aWFsaWFzOiBmYWxzZSxcbiAgICAgIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnLFxuICAgICAgc3RlbmNpbDogZmFsc2UsXG4gICAgfSk7XG4gICAgLy8gQ2FwIHBpeGVsIHJhdGlvIHRvIDEuMCB0byBtaW5pbWl6ZSBHUFUgZmlsbC1yYXRlICYgZnJhbWVidWZmZXIgVlJBTVxuICAgIHRoaXMucmVuZGVyZXIuc2V0UGl4ZWxSYXRpbyhNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAxLjApKTtcbiAgICB0aGlzLnJlbmRlcmVyLm91dHB1dENvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nID0gVEhSRUUuQUNFU0ZpbG1pY1RvbmVNYXBwaW5nO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmdFeHBvc3VyZSA9IDEuMDg7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAuZW5hYmxlZCA9IHRydWU7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAudHlwZSA9IFRIUkVFLkJhc2ljU2hhZG93TWFwO1xuXG4gICAgdGhpcy5zY2VuZSA9IG5ldyBUSFJFRS5TY2VuZSgpO1xuICAgIHRoaXMuY2FtZXJhID0gbmV3IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKDU0LCB3aW5kb3cuaW5uZXJXaWR0aCAvIHdpbmRvdy5pbm5lckhlaWdodCwgMC4xLCA0MjApO1xuXG4gICAgLy8gQ2FjaGUgRE9NIGVsZW1lbnRzXG4gICAgdGhpcy5lbFNjcmVlbnMgPSB7XG4gICAgICB0aXRsZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjcmVlbi10aXRsZScpISxcbiAgICAgIGh1ZDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjcmVlbi1odWQnKSEsXG4gICAgICBwYXVzZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjcmVlbi1wYXVzZScpISxcbiAgICAgIGNsZWFyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NyZWVuLWNsZWFyJykhLFxuICAgICAgZ2FtZW92ZXI6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY3JlZW4tZ2FtZW92ZXInKSEsXG4gICAgfTtcbiAgICB0aGlzLmVsSGVhcnRzID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcjaGVhcnRzLWJhciAuaGVhcnQnKSk7XG4gICAgdGhpcy5lbFRpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lcicpITtcbiAgICB0aGlzLmVsQWx0aXR1ZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFsdGl0dWRlJykhO1xuICAgIHRoaXMuZWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gICAgdGhpcy5lbFNjb3JlUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUtcGlsbCcpITtcbiAgICB0aGlzLmVsU2NvcmVQb3B1cHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NvcmUtcG9wdXBzJykhO1xuICAgIHRoaXMuZWxEaWZmTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWRpZmYtbGFiZWwnKSE7XG4gICAgdGhpcy5lbERvZGdlUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZG9kZ2UtcGlsbCcpITtcbiAgICB0aGlzLmVsQWx0RmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbHQtZ2F1Z2UtZmlsbCcpITtcbiAgICB0aGlzLmVsQWx0TWFya2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FsdC1nYXVnZS1tYXJrZXInKSE7XG4gICAgdGhpcy5lbERhbWFnZUZsYXNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RhbWFnZS1mbGFzaCcpITtcbiAgICB0aGlzLmVsU3VtbWl0Rmxhc2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWl0LWZsYXNoJykhO1xuICAgIHRoaXMuZWxCdG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbEJ0bkNhbVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jYW0tdGl0bGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmVsQnRuQ2FtSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jYW0taHVkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbERyb3BPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Ryb3Atb3ZlcmxheScpITtcbiAgICB0aGlzLmVsTG9hZGluZ092ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXZhdGFyLWxvYWRpbmctb3ZlcmxheScpITtcbiAgICB0aGlzLmVsTG9hZGluZ1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXZhdGFyLWxvYWRpbmctdGV4dCcpITtcbiAgICB0aGlzLmVsQXZhdGFySW5wdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXZhdGFyLWZpbGUtaW5wdXQnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuZWxBdmF0YXJTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXZhdGFyLXN0YXR1cy1sYWJlbCcpITtcbiAgICB0aGlzLmVsQnRuQXZhdGFyUmVzZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWF2YXRhci1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZWxBdmF0YXJUb2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhdmF0YXItdG9hc3QnKSE7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZUNhbWVyYVVpKCk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLnJlZ2lzdGVyRGVidWdIYW5kbGUoKTtcbiAgICB2b2lkIHRoaXMuaW5pdEFzeW5jKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGluaXRBc3luYygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBsb2FkZXIgPSBuZXcgR0xURkxvYWRlcigpO1xuICAgIGNvbnN0IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG5cbiAgICB0aGlzLndvcmxkID0gYXdhaXQgYnVpbGRXb3JsZCh0aGlzLnNjZW5lLCBsb2FkZXIsIHRleExvYWRlcik7XG4gICAgdGhpcy5oYXphcmRzID0gbmV3IEhhemFyZE1hbmFnZXIodGhpcy5zY2VuZSwgdGhpcy53b3JsZC5ncmFkaWVudE1hcCk7XG4gICAgdGhpcy5nZW1zID0gbmV3IEdlbU1vbGVNYW5hZ2VyKHRoaXMuc2NlbmUpO1xuICAgIHRoaXMuZmluYWxlID0gbmV3IFN1bW1pdEZpbmFsZUVmZmVjdHModGhpcy5zY2VuZSk7XG5cbiAgICBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICB0aGlzLmNsaW1iZXIubG9hZChsb2FkZXIsIHRoaXMud29ybGQuZ3JhZGllbnRNYXApLFxuICAgICAgdGhpcy5oYXphcmRzLmxvYWQobG9hZGVyLCB0ZXhMb2FkZXIsIHRoaXMud29ybGQuZ3JhZGllbnRNYXApLFxuICAgICAgdGhpcy5nZW1zLmxvYWQobG9hZGVyLCB0aGlzLndvcmxkLmdyYWRpZW50TWFwKSxcbiAgICBdKTtcblxuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuY2xpbWJlci5ncm91cCk7XG4gICAgdGhpcy5jbGltYmVyLmF0dGFjaEVmZmVjdHModGhpcy5zY2VuZSwgdGhpcy53b3JsZC5maW5kTmVhcmVzdEhvbGQpO1xuICAgIHRoaXMucmVzZXRUb1RpdGxlUG9zZSgpO1xuICAgIHRoaXMudXBkYXRlQXZhdGFyVWkoKTtcbiAgICB0aGlzLnJlYWR5ID0gdHJ1ZTtcblxuICAgIGxvYWRCZXN0UmVjb3JkcygpLnRoZW4oKHJlY29yZHMpID0+IHtcbiAgICAgIHRoaXMuYmVzdFJlY29yZHMgPSByZWNvcmRzO1xuICAgICAgdGhpcy5yZWZyZXNoQmVzdFJlY29yZExhYmVscygpO1xuICAgIH0pO1xuICAgIGxvYWRDYW1lcmFNb2RlKCkudGhlbigobW9kZSkgPT4ge1xuICAgICAgaWYgKG1vZGUgIT09IHRoaXMuY2FtZXJhTW9kZSkge1xuICAgICAgICB0aGlzLnNldENhbWVyYU1vZGUobW9kZSwgZmFsc2UpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCB1bmxvY2tPbmNlID0gKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja09uY2UpO1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2tPbmNlKTtcbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja09uY2UpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrT25jZSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoWydBcnJvd1VwJywgJ0Fycm93RG93bicsICdBcnJvd0xlZnQnLCAnQXJyb3dSaWdodCcsICdTcGFjZSddLmluY2x1ZGVzKGUuY29kZSkpIHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH1cbiAgICAgIGlmIChlLmNvZGUgPT09ICdFc2NhcGUnICYmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2NyZWVuID09PSAncGF1c2VkJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy5wYXVzZUdhbWUoKTtcbiAgICAgICAgZWxzZSB0aGlzLnJlc3VtZUdhbWUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUuY29kZSA9PT0gJ0tleUMnICYmICF0aGlzLmtleXMuaGFzKGUuY29kZSkgJiYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2NyZWVuID09PSAncGxheWluZycpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgICB0aGlzLnRvZ2dsZUNhbWVyYU1vZGUoKTtcbiAgICAgIH1cbiAgICAgIGlmICgoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ1NoaWZ0TGVmdCcgfHwgZS5jb2RlID09PSAnU2hpZnRSaWdodCcpICYmICF0aGlzLmtleXMuaGFzKGUuY29kZSkpIHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICB0aGlzLnRyeVNpZGVTdGVwKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMua2V5cy5hZGQoZS5jb2RlKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAgICB0aGlzLmtleXMuZGVsZXRlKGUuY29kZSk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignYmx1cicsICgpID0+IHtcbiAgICAgIHRoaXMua2V5cy5jbGVhcigpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2dhbWVwYWRjb25uZWN0ZWQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhc0dhbWVwYWQgPSB0cnVlO1xuICAgIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdnYW1lcGFkZGlzY29ubmVjdGVkJywgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgICAgIHRoaXMuaGFzR2FtZXBhZCA9IEFycmF5LmZyb20ocGFkcykuc29tZSgocCkgPT4gcCAhPT0gbnVsbCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgdGhpcy5oYXNHYW1lcGFkID0gZmFsc2U7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBEaWZmaWN1bHR5IGNhcmRzXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnI2RpZmZpY3VsdHktZ3JpZCAuZGlmZi1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgICAgY29uc3QgZGlmZiA9IGJ0bi5nZXRBdHRyaWJ1dGUoJ2RhdGEtZGlmZicpIGFzIERpZmZpY3VsdHlJZDtcbiAgICAgICAgaWYgKGRpZmYgJiYgRElGRklDVUxUSUVTW2RpZmZdKSB7XG4gICAgICAgICAgdGhpcy5zZXREaWZmaWN1bHR5KGRpZmYpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEJ1dHRvbnNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnRSdW4odGhpcy5kaWZmaWN1bHR5KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnBhdXNlR2FtZSgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN1bWUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnJlc3VtZUdhbWUoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UtdGl0bGUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnJldHVyblRvVGl0bGUoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xlYXItcmV0cnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0UnVuKHRoaXMuZGlmZmljdWx0eSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsZWFyLXRpdGxlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5yZXR1cm5Ub1RpdGxlKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdvLXJldHJ5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5zdGFydFJ1bih0aGlzLmRpZmZpY3VsdHkpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nby10aXRsZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMucmV0dXJuVG9UaXRsZSgpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgb25DYW1lcmFUb2dnbGVDbGljayA9ICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnRvZ2dsZUNhbWVyYU1vZGUoKTtcbiAgICB9O1xuICAgIHRoaXMuZWxCdG5DYW1UaXRsZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG9uQ2FtZXJhVG9nZ2xlQ2xpY2spO1xuICAgIHRoaXMuZWxCdG5DYW1IdWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBvbkNhbWVyYVRvZ2dsZUNsaWNrKTtcblxuICAgIHRoaXMuZWxCdG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmVsQnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNyBPRkYnIDogJ1x1RDgzRFx1REQwQSBPTic7XG4gICAgfSk7XG5cbiAgICAvLyAtLS0tIEN1c3RvbSBBdmF0YXIgRmlsZSBQaWNrZXIgKC52cm0pIC0tLS1cbiAgICBjb25zdCBvcGVuRmlsZVBpY2tlciA9ICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLmVsQXZhdGFySW5wdXQudmFsdWUgPSAnJztcbiAgICAgIHRoaXMuZWxBdmF0YXJJbnB1dC5jbGljaygpO1xuICAgIH07XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hdmF0YXItdXBsb2FkJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb3BlbkZpbGVQaWNrZXIpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UtYXZhdGFyJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb3BlbkZpbGVQaWNrZXIpO1xuXG4gICAgdGhpcy5lbEJ0bkF2YXRhclJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMucmVzZXRBdmF0YXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxBdmF0YXJJbnB1dC5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB7XG4gICAgICBjb25zdCBmaWxlcyA9IHRoaXMuZWxBdmF0YXJJbnB1dC5maWxlcztcbiAgICAgIGlmIChmaWxlcyAmJiBmaWxlcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHZvaWQgdGhpcy5oYW5kbGVBdmF0YXJGaWxlcyhBcnJheS5mcm9tKGZpbGVzKSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyAtLS0tIERyYWctYW5kLURyb3AgKC52cm0pIGFueXdoZXJlIG9udG8gdGhlIHdpbmRvdyAtLS0tXG4gICAgLy8gVXNlIGNhcHR1cmUgcGhhc2Ugc28gVUkgb3ZlcmxheXMgbmV2ZXIgc3dhbGxvdyBkcmFnL2Ryb3AgZXZlbnRzIG9uIHRpdGxlIG9yIGdhbWVwbGF5IHNjcmVlbnMuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgICAnZHJhZ2VudGVyJyxcbiAgICAgIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5kcmFnRGVwdGgrKztcbiAgICAgICAgdGhpcy5lbERyb3BPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgfSxcbiAgICAgIHRydWUsXG4gICAgKTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKFxuICAgICAgJ2RyYWdvdmVyJyxcbiAgICAgIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKGUuZGF0YVRyYW5zZmVyKSB7XG4gICAgICAgICAgZS5kYXRhVHJhbnNmZXIuZHJvcEVmZmVjdCA9ICdjb3B5JztcbiAgICAgICAgfVxuICAgICAgICBpZiAoIXRoaXMuZWxEcm9wT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2FjdGl2ZScpKSB7XG4gICAgICAgICAgdGhpcy5lbERyb3BPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgdHJ1ZSxcbiAgICApO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgICAnZHJhZ2xlYXZlJyxcbiAgICAgIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5kcmFnRGVwdGggPSBNYXRoLm1heCgwLCB0aGlzLmRyYWdEZXB0aCAtIDEpO1xuICAgICAgICBpZiAodGhpcy5kcmFnRGVwdGggPT09IDAgfHwgZS5yZWxhdGVkVGFyZ2V0ID09PSBudWxsKSB7XG4gICAgICAgICAgdGhpcy5kcmFnRGVwdGggPSAwO1xuICAgICAgICAgIHRoaXMuZWxEcm9wT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHRydWUsXG4gICAgKTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKFxuICAgICAgJ2RyYWdlbmQnLFxuICAgICAgKCkgPT4ge1xuICAgICAgICB0aGlzLmRyYWdEZXB0aCA9IDA7XG4gICAgICAgIHRoaXMuZWxEcm9wT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICAgIH0sXG4gICAgICB0cnVlLFxuICAgICk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAgICdkcm9wJyxcbiAgICAgIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgdGhpcy5kcmFnRGVwdGggPSAwO1xuICAgICAgICB0aGlzLmVsRHJvcE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgICAgIGlmICh0aGlzLmlzTG9hZGluZ0F2YXRhcikgcmV0dXJuO1xuXG4gICAgICAgIGNvbnN0IGR0ID0gZS5kYXRhVHJhbnNmZXI7XG4gICAgICAgIGlmICghZHQpIHtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdCgnXHUzMEM5XHUzMEVEXHUzMEMzXHUzMEQ3XHUzMDU1XHUzMDhDXHUzMDVGXHUzMEQ1XHUzMEExXHUzMEE0XHUzMEVCXHUzMDkyXHU4QUFEXHUzMDdGXHU4RkJDXHUzMDgxXHUzMDdFXHUzMDVCXHUzMDkzXHUzMDY3XHUzMDU3XHUzMDVGJywgdHJ1ZSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgZHJvcHBlZEZpbGVzID0gZHQuZmlsZXMgPyBBcnJheS5mcm9tKGR0LmZpbGVzKSA6IFtdO1xuICAgICAgICBpZiAoZHJvcHBlZEZpbGVzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgIHRoaXMuc2hvd1RvYXN0KCdcdTVCRkVcdTVGRENcdTMwNTlcdTMwOEJcdTMwRTJcdTMwQzdcdTMwRUJcdTMwRDVcdTMwQTFcdTMwQTRcdTMwRUJcdUZGMDgudnJtXHVGRjA5XHUzMDRDXHU4OThCXHUzMDY0XHUzMDRCXHUzMDhBXHUzMDdFXHUzMDVCXHUzMDkzXHUzMDY3XHUzMDU3XHUzMDVGJywgdHJ1ZSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgdm9pZCB0aGlzLmhhbmRsZUF2YXRhckZpbGVzKGRyb3BwZWRGaWxlcyk7XG4gICAgICB9LFxuICAgICAgdHJ1ZSxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSB5aWVsZFRvUGFpbnQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB7XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4ge1xuICAgICAgICB3aW5kb3cuc2V0VGltZW91dChyZXNvbHZlLCAwKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRBdmF0YXJMb2FkaW5nKGFjdGl2ZTogYm9vbGVhbiwgbWVzc2FnZSA9ICdcdTMwRTJcdTMwQzdcdTMwRUJcdTMwOTJcdThBQURcdTMwN0ZcdThGQkNcdTMwN0ZcdTRFMkQuLi4nKTogdm9pZCB7XG4gICAgdGhpcy5pc0xvYWRpbmdBdmF0YXIgPSBhY3RpdmU7XG4gICAgdGhpcy5lbExvYWRpbmdUZXh0LnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLmVsTG9hZGluZ092ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYWN0aXZlKTtcbiAgICB0aGlzLmVsTG9hZGluZ092ZXJsYXkuc2V0QXR0cmlidXRlKCdhcmlhLWhpZGRlbicsIGFjdGl2ZSA/ICdmYWxzZScgOiAndHJ1ZScpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCBpc0Vycm9yID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmVsQXZhdGFyVG9hc3QudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMuZWxBdmF0YXJUb2FzdC5jbGFzc0xpc3QudG9nZ2xlKCdlcnJvcicsIGlzRXJyb3IpO1xuICAgIHRoaXMuZWxBdmF0YXJUb2FzdC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmVsQXZhdGFyVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9LCAzNDAwKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQXZhdGFyVWkoKTogdm9pZCB7XG4gICAgdGhpcy5lbEF2YXRhclN0YXR1cy50ZXh0Q29udGVudCA9IGBcdTMwQTJcdTMwRDBcdTMwQkZcdTMwRkNcdUZGMUEke3RoaXMuY2xpbWJlci5hdmF0YXJOYW1lfWA7XG4gICAgdGhpcy5lbEJ0bkF2YXRhclJlc2V0LnN0eWxlLmRpc3BsYXkgPSB0aGlzLmNsaW1iZXIuaXNDdXN0b21BdmF0YXIgPyAnaW5saW5lLWZsZXgnIDogJ25vbmUnO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoYW5kbGVBdmF0YXJGaWxlcyhmaWxlczogRmlsZVtdKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMuaXNMb2FkaW5nQXZhdGFyKSByZXR1cm47XG5cbiAgICBjb25zdCBtb2RlbEZpbGUgPSBmaWxlcy5maW5kKChmKSA9PiBmLm5hbWUudG9Mb3dlckNhc2UoKS5lbmRzV2l0aCgnLnZybScpKTtcbiAgICBpZiAoIW1vZGVsRmlsZSkge1xuICAgICAgdGhpcy5zZXRBdmF0YXJMb2FkaW5nKGZhbHNlKTtcbiAgICAgIHRoaXMuZWxBdmF0YXJJbnB1dC52YWx1ZSA9ICcnO1xuICAgICAgdGhpcy5zaG93VG9hc3QoJy52cm0gXHUzMEQ1XHUzMEExXHUzMEE0XHUzMEVCXHUzMDkyXHU5MDc4XHU2MjlFXHUzMDU3XHUzMDY2XHUzMDRGXHUzMDYwXHUzMDU1XHUzMDQ0JywgdHJ1ZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdHJ5IHtcbiAgICAgIHRoaXMuc2V0QXZhdGFyTG9hZGluZyh0cnVlLCAnXHUzMEUyXHUzMEM3XHUzMEVCXHUzMDkyXHU4QUFEXHUzMDdGXHU4RkJDXHUzMDdGXHU0RTJELi4uJyk7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnXHUzMEUyXHUzMEM3XHUzMEVCXHUzMDkyXHU4QUFEXHUzMDdGXHU4RkJDXHUzMDdGXHU0RTJELi4uJyk7XG4gICAgICBhd2FpdCB0aGlzLnlpZWxkVG9QYWludCgpO1xuXG4gICAgICAvLyBGcmVlIHByZXZpb3VzIGN1c3RvbSBhdmF0YXIgR1BVIHJlc291cmNlcyBCRUZPUkUgYWxsb2NhdGluZyB0aGUgbmV3IG9uZSB0byBhdm9pZCBwZWFrIFZSQU0gc3Bpa2VzXG4gICAgICBpZiAodGhpcy5jbGltYmVyLmlzQ3VzdG9tQXZhdGFyKSB7XG4gICAgICAgIHRoaXMuY2xpbWJlci5yZXNldFRvRGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlckxpc3RzLmRpc3Bvc2UoKTtcbiAgICAgICAgYXdhaXQgdGhpcy55aWVsZFRvUGFpbnQoKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgYnVmZmVyID0gYXdhaXQgbW9kZWxGaWxlLmFycmF5QnVmZmVyKCk7XG4gICAgICBjb25zdCBsb2FkZWROYW1lID0gYXdhaXQgdGhpcy5sb2FkQXZhdGFyRnJvbUJ1ZmZlcihidWZmZXIsIG1vZGVsRmlsZS5uYW1lKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGBcdTMwQTJcdTMwRDBcdTMwQkZcdTMwRkNcdTU5MDlcdTY2RjRcdTVCOENcdTRFODZcdUZGMUEke2xvYWRlZE5hbWV9YCk7XG4gICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gbG9hZCBhdmF0YXI6JywgZXJyKTtcbiAgICAgIHRoaXMudXBkYXRlQXZhdGFyVWkoKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdcdTMwRTJcdTMwQzdcdTMwRUJcdTMwNkVcdThBQURcdTMwN0ZcdThGQkNcdTMwN0ZcdTMwNkJcdTU5MzFcdTY1NTdcdTMwNTdcdTMwN0VcdTMwNTdcdTMwNUZcdUZGMDgudnJtIFx1NUY2Mlx1NUYwRlx1MzA0Qlx1NzhCQVx1OEE4RFx1MzA1N1x1MzA2Nlx1MzA0Rlx1MzA2MFx1MzA1NVx1MzA0NFx1RkYwOScsIHRydWUpO1xuICAgIH0gZmluYWxseSB7XG4gICAgICB0aGlzLnNldEF2YXRhckxvYWRpbmcoZmFsc2UpO1xuICAgICAgdGhpcy5lbEF2YXRhcklucHV0LnZhbHVlID0gJyc7XG4gICAgICB0aGlzLmFjY3VtdWxhdG9yID0gMDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgbG9hZEF2YXRhckZyb21CdWZmZXIoYnVmZmVyOiBBcnJheUJ1ZmZlciwgZmlsZU5hbWU6IHN0cmluZyk6IFByb21pc2U8c3RyaW5nPiB7XG4gICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgdGhpcy5jbGltYmVyLmxvYWRWcm1Gcm9tQnVmZmVyKGJ1ZmZlciwgZmlsZU5hbWUpO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyTGlzdHMuZGlzcG9zZSgpO1xuICAgIHRoaXMudXBkYXRlQXZhdGFyVWkoKTtcbiAgICB0aGlzLm5lZWRzUGF1c2VSZW5kZXIgPSB0cnVlO1xuICAgIHRoaXMuc3luY0RlYnVnU3RhdGUoKTtcbiAgICByZXR1cm4gcmVzdWx0Lm5hbWU7XG4gIH1cblxuICBwdWJsaWMgcmVzZXRBdmF0YXIoc2lsZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmNsaW1iZXIucmVzZXRUb0RlZmF1bHQoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlckxpc3RzLmRpc3Bvc2UoKTtcbiAgICB0aGlzLnVwZGF0ZUF2YXRhclVpKCk7XG4gICAgdGhpcy5uZWVkc1BhdXNlUmVuZGVyID0gdHJ1ZTtcbiAgICBpZiAoIXNpbGVudCkge1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ1x1MzBDN1x1MzBENVx1MzBBOVx1MzBFQlx1MzBDOFx1MzBBMlx1MzBEMFx1MzBCRlx1MzBGQ1x1MzA2Qlx1NjIzQlx1MzA1N1x1MzA3RVx1MzA1N1x1MzA1RicpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNEZWJ1Z1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSA9ICgpOiB2b2lkID0+IHtcbiAgICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbWVyYS5hc3BlY3QgPSB3IC8gTWF0aC5tYXgoMSwgaCk7XG4gICAgdGhpcy5jYW1lcmEuZm92ID0gdGhpcy5jYW1lcmEuYXNwZWN0IDwgMC44NSA/IDY0IDogNTQ7XG4gICAgdGhpcy5jYW1lcmEudXBkYXRlUHJvamVjdGlvbk1hdHJpeCgpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U2l6ZSh3LCBoLCBmYWxzZSk7XG4gICAgdGhpcy5uZWVkc1BhdXNlUmVuZGVyID0gdHJ1ZTtcbiAgfTtcblxuICBwdWJsaWMgc2V0RGlmZmljdWx0eShkaWZmOiBEaWZmaWN1bHR5SWQpOiB2b2lkIHtcbiAgICB0aGlzLmRpZmZpY3VsdHkgPSBkaWZmO1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJyNkaWZmaWN1bHR5LWdyaWQgLmRpZmYtY2FyZCcpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgYnRuLmdldEF0dHJpYnV0ZSgnZGF0YS1kaWZmJykgPT09IGRpZmYpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldENhbWVyYU1vZGUobW9kZTogQ2FtZXJhTW9kZSwgbm90aWZ5ID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMuY2FtZXJhTW9kZSA9IG1vZGU7XG4gICAgdGhpcy51cGRhdGVDYW1lcmFVaSgpO1xuICAgIHZvaWQgc2F2ZUNhbWVyYU1vZGUobW9kZSk7XG4gICAgaWYgKG5vdGlmeSkge1xuICAgICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICAgIG1vZGUgPT09ICd0b3BEb3duJyA/ICdcdTg5OTZcdTcwQjlcdTUyMDdcdTY2RkZcdUZGMUFcdTg5OEJcdTRFMEJcdTMwOERcdTMwNTdcdTg5OTZcdTcwQjknIDogJ1x1ODk5Nlx1NzBCOVx1NTIwN1x1NjZGRlx1RkYxQVx1NkExOVx1NkU5Nlx1ODk5Nlx1NzBCOScsXG4gICAgICApO1xuICAgIH1cbiAgICB0aGlzLm5lZWRzUGF1c2VSZW5kZXIgPSB0cnVlO1xuICAgIHRoaXMuc3luY0RlYnVnU3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVDYW1lcmFNb2RlKCk6IENhbWVyYU1vZGUge1xuICAgIGNvbnN0IG5leHQ6IENhbWVyYU1vZGUgPSB0aGlzLmNhbWVyYU1vZGUgPT09ICdkZWZhdWx0JyA/ICd0b3BEb3duJyA6ICdkZWZhdWx0JztcbiAgICB0aGlzLnNldENhbWVyYU1vZGUobmV4dCwgdHJ1ZSk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNhbWVyYVVpKCk6IHZvaWQge1xuICAgIGNvbnN0IGlzVG9wRG93biA9IHRoaXMuY2FtZXJhTW9kZSA9PT0gJ3RvcERvd24nO1xuICAgIGlmICh0aGlzLmVsQnRuQ2FtVGl0bGUpIHtcbiAgICAgIHRoaXMuZWxCdG5DYW1UaXRsZS50ZXh0Q29udGVudCA9IGlzVG9wRG93biA/ICdcdUQ4M0RcdURDRjcgXHU4OTk2XHU3MEI5XHVGRjFBXHU4OThCXHU0RTBCXHUzMDhEXHUzMDU3XHU4OTk2XHU3MEI5JyA6ICdcdUQ4M0RcdURDRjcgXHU4OTk2XHU3MEI5XHVGRjFBXHU2QTE5XHU2RTk2XHU4OTk2XHU3MEI5JztcbiAgICAgIHRoaXMuZWxCdG5DYW1UaXRsZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUtY2FtJywgaXNUb3BEb3duKTtcbiAgICAgIHRoaXMuZWxCdG5DYW1UaXRsZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhpc1RvcERvd24pKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuZWxCdG5DYW1IdWQpIHtcbiAgICAgIHRoaXMuZWxCdG5DYW1IdWQudGV4dENvbnRlbnQgPSBpc1RvcERvd24gPyAnXHVEODNEXHVEQ0Y3IFx1ODk4Qlx1NEUwQlx1MzA4RFx1MzA1NycgOiAnXHVEODNEXHVEQ0Y3IFx1NkExOVx1NkU5Nic7XG4gICAgICB0aGlzLmVsQnRuQ2FtSHVkLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1jYW0nLCBpc1RvcERvd24pO1xuICAgICAgdGhpcy5lbEJ0bkNhbUh1ZC5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhpc1RvcERvd24pKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hCZXN0UmVjb3JkTGFiZWxzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgaWQgb2YgWydlYXN5JywgJ25vcm1hbCcsICdoYXJkJ10gYXMgRGlmZmljdWx0eUlkW10pIHtcbiAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYGJlc3QtJHtpZH1gKTtcbiAgICAgIGlmICghZWwpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgdmFsID0gdGhpcy5iZXN0UmVjb3Jkc1tpZF07XG4gICAgICBlbC50ZXh0Q29udGVudCA9IHZhbCAhPT0gbnVsbCA/IGBCRVNUICR7Zm9ybWF0VGltZSh2YWwpfWAgOiAnQkVTVCAtLTotLS4tLSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZXRBY3RpdmVTY3JlZW4obmFtZTogR2FtZVNjcmVlbik6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gbmFtZTtcbiAgICB0aGlzLmVsU2NyZWVucy50aXRsZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBuYW1lID09PSAndGl0bGUnKTtcbiAgICB0aGlzLmVsU2NyZWVucy5odWQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgbmFtZSA9PT0gJ3BsYXlpbmcnIHx8IG5hbWUgPT09ICdwYXVzZWQnIHx8IG5hbWUgPT09ICdmYWxsaW5nJyk7XG4gICAgdGhpcy5lbFNjcmVlbnMucGF1c2UuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgbmFtZSA9PT0gJ3BhdXNlZCcpO1xuICAgIHRoaXMuZWxTY3JlZW5zLmNsZWFyLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIG5hbWUgPT09ICdjbGVhcicpO1xuICAgIHRoaXMuZWxTY3JlZW5zLmdhbWVvdmVyLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIG5hbWUgPT09ICdnYW1lb3ZlcicpO1xuXG4gICAgc2V0VG91Y2hHYW1lcGFkQWN0aXZlKG5hbWUgPT09ICdwbGF5aW5nJyk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyUnVuVGltZXJzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjb3JlQnVtcFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuc2NvcmVCdW1wVGltZXIpO1xuICAgICAgdGhpcy5zY29yZUJ1bXBUaW1lciA9IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLmRhbWFnZUZsYXNoVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5kYW1hZ2VGbGFzaFRpbWVyKTtcbiAgICAgIHRoaXMuZGFtYWdlRmxhc2hUaW1lciA9IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLnN1bW1pdEZsYXNoVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5zdW1taXRGbGFzaFRpbWVyKTtcbiAgICAgIHRoaXMuc3VtbWl0Rmxhc2hUaW1lciA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMuZWxTY29yZVBpbGwuY2xhc3NMaXN0LnJlbW92ZSgnYnVtcCcpO1xuICAgIHRoaXMuZWxEYW1hZ2VGbGFzaC5zdHlsZS5vcGFjaXR5ID0gJzAnO1xuICAgIHRoaXMuZWxTdW1taXRGbGFzaC5zdHlsZS5vcGFjaXR5ID0gJzAnO1xuICAgIHRoaXMuZWxTY29yZVBvcHVwcy5yZXBsYWNlQ2hpbGRyZW4oKTtcbiAgICB0aGlzLmFjY3VtdWxhdG9yID0gMDtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRUb1RpdGxlUG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyUnVuVGltZXJzKCk7XG4gICAgdGhpcy5jYW1lcmFTbmFwTmVlZGVkID0gdHJ1ZTtcbiAgICB0aGlzLnBsYXllclggPSAwO1xuICAgIHRoaXMucGxheWVyWSA9IDAuMjtcbiAgICB0aGlzLnBsYXllclogPSAxLjI1O1xuICAgIHRoaXMudnggPSAwO1xuICAgIHRoaXMudnkgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSBDTElGRl9DT05TVEFOVFMuTUFYX0xJVkVTO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMucnVuVGltZSA9IDA7XG4gICAgdGhpcy5pbnZ1bG5UaW1lciA9IDA7XG4gICAgdGhpcy5oaXRTdGFnZ2VyVGltZXIgPSAwO1xuICAgIHRoaXMuZG9kZ2VUaW1lciA9IDA7XG4gICAgdGhpcy5kb2RnZUNvb2xkb3duID0gMDtcbiAgICB0aGlzLmNsaW1iZXIuc2V0SGl0Rmxhc2goMCk7XG4gICAgdGhpcy5jbGltYmVyLnNldEJsaW5rVmlzaWJsZSh0cnVlKTtcbiAgICB0aGlzLmNsaW1iZXIuY2xlYXJFZmZlY3RzKCk7XG4gICAgdGhpcy5jbGltYmVyLmdyb3VwLnBvc2l0aW9uLnNldCh0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgdGhpcy5wbGF5ZXJaKTtcbiAgICB0aGlzLmNsaW1iZXIucmVzZXRQb3NlUm90YXRpb24oTWF0aC5QSSwgJ3RpdGxlJyk7XG4gICAgaWYgKHRoaXMud29ybGQpIHtcbiAgICAgIHRoaXMud29ybGQuZmluaXNoVGFwZS52aXNpYmxlID0gdHJ1ZTtcbiAgICAgIHRoaXMud29ybGQudXBkYXRlU3VuRm9jdXMoMCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmhhemFyZHMpIHtcbiAgICAgIHRoaXMuaGF6YXJkcy5jbGVhcigpO1xuICAgIH1cbiAgICBpZiAodGhpcy5nZW1zKSB7XG4gICAgICB0aGlzLmdlbXMucmVzZXQoKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuZmluYWxlKSB7XG4gICAgICB0aGlzLmZpbmFsZS5zdG9wKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJldHVyblRvVGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5zdG9wU3VtbWl0RmluYWxlKCk7XG4gICAgdGhpcy5hdWRpby5zZXRCZ21EdWNrKGZhbHNlKTtcbiAgICB0aGlzLmF1ZGlvLnN0b3BCZ20oKTtcbiAgICB0aGlzLmtleXMuY2xlYXIoKTtcbiAgICB0aGlzLmVsQXZhdGFySW5wdXQudmFsdWUgPSAnJztcbiAgICAvLyBBdXRvbWF0aWNhbGx5IHJlc2V0IGFueSBsb2FkZWQgY3VzdG9tIG1vZGVsIGJhY2sgdG8gZGVmYXVsdCBhbmQgcmVsZWFzZSBHUFUgcmVzb3VyY2VzXG4gICAgLy8gc28gc3Vic2VxdWVudCBydW5zIGFuZCBmb2xkZXIgbW9kZWwgY2hhbmdlcyBzdGF5IGZhc3QgYW5kIG1lbW9yeS1jbGVhbi5cbiAgICBpZiAodGhpcy5jbGltYmVyLmlzQ3VzdG9tQXZhdGFyKSB7XG4gICAgICB0aGlzLmNsaW1iZXIucmVzZXRUb0RlZmF1bHQoKTtcbiAgICAgIHRoaXMudXBkYXRlQXZhdGFyVWkoKTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXJMaXN0cy5kaXNwb3NlKCk7XG4gICAgdGhpcy5yZXNldFRvVGl0bGVQb3NlKCk7XG4gICAgdGhpcy5zZXRBY3RpdmVTY3JlZW4oJ3RpdGxlJyk7XG4gICAgdGhpcy5zeW5jRGVidWdTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0UnVuKGRpZmY/OiBEaWZmaWN1bHR5SWQpOiB2b2lkIHtcbiAgICBpZiAoZGlmZiAmJiBESUZGSUNVTFRJRVNbZGlmZl0pIHtcbiAgICAgIHRoaXMuc2V0RGlmZmljdWx0eShkaWZmKTtcbiAgICB9XG4gICAgdGhpcy5hdWRpby5zdG9wU3VtbWl0RmluYWxlKCk7XG4gICAgdGhpcy5jbGVhclJ1blRpbWVycygpO1xuICAgIHRoaXMuY2FtZXJhU25hcE5lZWRlZCA9IHRydWU7XG4gICAgdGhpcy5wbGF5ZXJYID0gMDtcbiAgICB0aGlzLnBsYXllclkgPSAwLjY7XG4gICAgdGhpcy5wbGF5ZXJaID0gQ0xJRkZfQ09OU1RBTlRTLlBMQVlFUl9aO1xuICAgIHRoaXMudnggPSAwO1xuICAgIHRoaXMudnkgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSBDTElGRl9DT05TVEFOVFMuTUFYX0xJVkVTO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMucnVuVGltZSA9IDA7XG4gICAgdGhpcy5wZWFrQWx0aXR1ZGUgPSAwO1xuICAgIHRoaXMuZG9kZ2VUaW1lciA9IDA7XG4gICAgdGhpcy5kb2RnZUNvb2xkb3duID0gMDtcbiAgICB0aGlzLmRvZGdlRGlyID0gMDtcbiAgICB0aGlzLmludnVsblRpbWVyID0gMDtcbiAgICB0aGlzLmhpdFN0YWdnZXJUaW1lciA9IDA7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMDtcbiAgICB0aGlzLmZhbGxUaW1lciA9IDA7XG5cbiAgICB0aGlzLmNsaW1iZXIuc2V0SGl0Rmxhc2goMCk7XG4gICAgdGhpcy5jbGltYmVyLnNldEJsaW5rVmlzaWJsZSh0cnVlKTtcbiAgICB0aGlzLmNsaW1iZXIuY2xlYXJFZmZlY3RzKCk7XG4gICAgdGhpcy5jbGltYmVyLnJlc2V0UG9zZVJvdGF0aW9uKDAsICdjbGltYmluZycpO1xuICAgIHRoaXMuY2xpbWJlci5ncm91cC5wb3NpdGlvbi5zZXQodGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclksIHRoaXMucGxheWVyWik7XG5cbiAgICBpZiAodGhpcy53b3JsZCkge1xuICAgICAgdGhpcy53b3JsZC5maW5pc2hUYXBlLnZpc2libGUgPSB0cnVlO1xuICAgICAgdGhpcy53b3JsZC51cGRhdGVTdW5Gb2N1cyh0aGlzLnBsYXllclkpO1xuICAgIH1cbiAgICBpZiAodGhpcy5oYXphcmRzKSB7XG4gICAgICB0aGlzLmhhemFyZHMuY2xlYXIoKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuZ2Vtcykge1xuICAgICAgdGhpcy5nZW1zLnJlc2V0KCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmZpbmFsZSkge1xuICAgICAgdGhpcy5maW5hbGUuc3RvcCgpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlckxpc3RzLmRpc3Bvc2UoKTtcblxuICAgIHRoaXMuZWxEaWZmTGFiZWwudGV4dENvbnRlbnQgPSBESUZGSUNVTFRJRVNbdGhpcy5kaWZmaWN1bHR5XS5sYWJlbEpwO1xuICAgIHRoaXMubGFzdEh1ZExpdmVzID0gLTE7XG4gICAgdGhpcy5sYXN0SHVkU2NvcmUgPSAtMTtcbiAgICB0aGlzLmxhc3RIdWREb2RnZVJlYWR5ID0gbnVsbDtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMuc2V0QWN0aXZlU2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5hdWRpby5zZXRCZ21EdWNrKGZhbHNlKTtcbiAgICB0aGlzLmF1ZGlvLnN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zeW5jRGVidWdTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVHZW1Db2xsZWN0ZWQoeDogbnVtYmVyLCB5OiBudW1iZXIsIHBvaW50czogbnVtYmVyLCBjb2xvckhleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zY29yZSArPSBwb2ludHM7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdnZW1fcGlja3VwJyk7XG4gICAgdGhpcy5lbFNjb3JlUGlsbC5jbGFzc0xpc3QuYWRkKCdidW1wJyk7XG4gICAgaWYgKHRoaXMuc2NvcmVCdW1wVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5zY29yZUJ1bXBUaW1lcik7XG4gICAgfVxuICAgIHRoaXMuc2NvcmVCdW1wVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmVsU2NvcmVQaWxsLmNsYXNzTGlzdC5yZW1vdmUoJ2J1bXAnKTtcbiAgICAgIHRoaXMuc2NvcmVCdW1wVGltZXIgPSBudWxsO1xuICAgIH0sIDE1MCk7XG5cbiAgICAvLyBQcm9qZWN0IDNEIGdlbSBwb3NpdGlvbiB0byBzY3JlZW4gY29vcmRpbmF0ZXMgZm9yIGZsb2F0aW5nIHNjb3JlIHBvcHVwXG4gICAgdGhpcy5fdG1wUHJvai5zZXQoeCwgeSArIDAuMzUsIENMSUZGX0NPTlNUQU5UUy5QTEFZRVJfWiArIDAuMik7XG4gICAgdGhpcy5fdG1wUHJvai5wcm9qZWN0KHRoaXMuY2FtZXJhKTtcbiAgICBjb25zdCBzeCA9ICh0aGlzLl90bXBQcm9qLnggKiAwLjUgKyAwLjUpICogd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3Qgc3kgPSAoLXRoaXMuX3RtcFByb2oueSAqIDAuNSArIDAuNSkgKiB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgaWYgKHN4ID49IDAgJiYgc3ggPD0gd2luZG93LmlubmVyV2lkdGggJiYgc3kgPj0gMCAmJiBzeSA8PSB3aW5kb3cuaW5uZXJIZWlnaHQpIHtcbiAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBlbC5jbGFzc05hbWUgPSAnZmxvYXRpbmctc2NvcmUnO1xuICAgICAgZWwudGV4dENvbnRlbnQgPSBgKyR7cG9pbnRzfWA7XG4gICAgICBlbC5zdHlsZS5sZWZ0ID0gYCR7c3gudG9GaXhlZCgxKX1weGA7XG4gICAgICBlbC5zdHlsZS50b3AgPSBgJHtzeS50b0ZpeGVkKDEpfXB4YDtcbiAgICAgIGlmIChwb2ludHMgPj0gMjAwKSB7XG4gICAgICAgIGVsLnN0eWxlLmNvbG9yID0gJyNmZmQ0MjYnO1xuICAgICAgICBlbC5zdHlsZS5mb250U2l6ZSA9ICcyOHB4JztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGVsLnN0eWxlLmNvbG9yID0gYCMke2NvbG9ySGV4LnRvU3RyaW5nKDE2KS5wYWRTdGFydCg2LCAnMCcpfWA7XG4gICAgICB9XG4gICAgICB0aGlzLmVsU2NvcmVQb3B1cHMuYXBwZW5kQ2hpbGQoZWwpO1xuICAgICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICBlbC5yZW1vdmUoKTtcbiAgICAgIH0sIDg2MCk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnN5bmNEZWJ1Z1N0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgcGF1c2VHYW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5zZXRCZ21EdWNrKHRydWUpO1xuICAgIHRoaXMubmVlZHNQYXVzZVJlbmRlciA9IHRydWU7XG4gICAgdGhpcy5zZXRBY3RpdmVTY3JlZW4oJ3BhdXNlZCcpO1xuICAgIHRoaXMuc3luY0RlYnVnU3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXN1bWVHYW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BhdXNlZCcpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnNldEJnbUR1Y2soZmFsc2UpO1xuICAgIHRoaXMuc2V0QWN0aXZlU2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5zeW5jRGVidWdTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRNb3ZlbWVudElucHV0KCk6IHsgaXg6IG51bWJlcjsgaXk6IG51bWJlcjsgZG9kZ2VQcmVzc2VkOiBib29sZWFuIH0ge1xuICAgIGxldCBpeCA9IDA7XG4gICAgbGV0IGl5ID0gMDtcbiAgICBpZiAodGhpcy5rZXlzLmhhcygnS2V5QScpIHx8IHRoaXMua2V5cy5oYXMoJ0Fycm93TGVmdCcpKSBpeCAtPSAxO1xuICAgIGlmICh0aGlzLmtleXMuaGFzKCdLZXlEJykgfHwgdGhpcy5rZXlzLmhhcygnQXJyb3dSaWdodCcpKSBpeCArPSAxO1xuICAgIGlmICh0aGlzLmtleXMuaGFzKCdLZXlXJykgfHwgdGhpcy5rZXlzLmhhcygnQXJyb3dVcCcpKSBpeSArPSAxO1xuICAgIGlmICh0aGlzLmtleXMuaGFzKCdLZXlTJykgfHwgdGhpcy5rZXlzLmhhcygnQXJyb3dEb3duJykpIGl5IC09IDE7XG5cbiAgICBsZXQgZG9kZ2VQcmVzc2VkID0gZmFsc2U7XG4gICAgaWYgKHRoaXMuaGFzR2FtZXBhZCkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcGFkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGNvbnN0IHBhZCA9IHBhZHNbaV07XG4gICAgICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1swXSkgPiAwLjI1KSBpeCA9IHBhZC5heGVzWzBdO1xuICAgICAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1sxXSkgPiAwLjI1KSBpeSA9IC1wYWQuYXhlc1sxXTtcbiAgICAgICAgICBpZiAocGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkKSBpeCA9IC0xO1xuICAgICAgICAgIGlmIChwYWQuYnV0dG9uc1sxNV0/LnByZXNzZWQpIGl4ID0gMTtcbiAgICAgICAgICBpZiAocGFkLmJ1dHRvbnNbMTJdPy5wcmVzc2VkKSBpeSA9IDE7XG4gICAgICAgICAgaWYgKHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCkgaXkgPSAtMTtcbiAgICAgICAgICBjb25zdCBidG5Eb2RnZSA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQpO1xuICAgICAgICAgIGlmIChidG5Eb2RnZSAmJiAhdGhpcy5wcmV2R2FtZXBhZERvZGdlKSB7XG4gICAgICAgICAgICBkb2RnZVByZXNzZWQgPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLnByZXZHYW1lcGFkRG9kZ2UgPSBidG5Eb2RnZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSBnYW1lcGFkIGFjY2VzcyBlcnJvcnNcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBJbiB0aGUgMTgwLWRlZ3JlZSByb3RhdGVkIHRvcC1kb3duIHZpZXcsIHNjcmVlbi1sZWZ0IG1hcHMgdG8gK1ggYW5kIHNjcmVlbi1yaWdodCB0byAtWC5cbiAgICBpZiAodGhpcy5jYW1lcmFNb2RlID09PSAndG9wRG93bicpIHtcbiAgICAgIGl4ID0gLWl4O1xuICAgIH1cblxuICAgIHRoaXMuX2lucHV0U3RhdGUuaXggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoaXgsIC0xLCAxKTtcbiAgICB0aGlzLl9pbnB1dFN0YXRlLml5ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGl5LCAtMSwgMSk7XG4gICAgdGhpcy5faW5wdXRTdGF0ZS5kb2RnZVByZXNzZWQgPSBkb2RnZVByZXNzZWQ7XG4gICAgcmV0dXJuIHRoaXMuX2lucHV0U3RhdGU7XG4gIH1cblxuICBwcml2YXRlIHRyeVNpZGVTdGVwKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmRvZGdlQ29vbGRvd24gPiAwIHx8IHRoaXMuaGl0U3RhZ2dlclRpbWVyID4gMCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgaXggfSA9IHRoaXMuZ2V0TW92ZW1lbnRJbnB1dCgpO1xuICAgIGxldCBkaXIgPSAwO1xuICAgIGlmIChpeCA8IC0wLjE1KSBkaXIgPSAtMTtcbiAgICBlbHNlIGlmIChpeCA+IDAuMTUpIGRpciA9IDE7XG4gICAgZWxzZSBkaXIgPSB0aGlzLmhhemFyZHMgPyB0aGlzLmhhemFyZHMuZ2V0TmVhcmVzdERhbmdlckRpcmVjdGlvbih0aGlzLnBsYXllclgpIDogMTtcblxuICAgIGlmIChkaXIgPCAwICYmIHRoaXMucGxheWVyWCA8PSAtQ0xJRkZfQ09OU1RBTlRTLkhBTEZfUExBWV9XSURUSCArIDAuMzUpIGRpciA9IDE7XG4gICAgaWYgKGRpciA+IDAgJiYgdGhpcy5wbGF5ZXJYID49IENMSUZGX0NPTlNUQU5UUy5IQUxGX1BMQVlfV0lEVEggLSAwLjM1KSBkaXIgPSAtMTtcblxuICAgIHRoaXMuZG9kZ2VEaXIgPSBkaXI7XG4gICAgdGhpcy5kb2RnZVRpbWVyID0gMC4yMDtcbiAgICB0aGlzLmRvZGdlQ29vbGRvd24gPSAwLjU4O1xuICAgIHRoaXMuYXVkaW8ucGxheSgnc2lkZXN0ZXAnKTtcbiAgfVxuXG4gIHB1YmxpYyBhcHBseVJvY2tIaXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pbnZ1bG5UaW1lciA+IDApIHJldHVybjtcbiAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgncm9ja19oaXQnKTtcbiAgICB0aGlzLnNoYWtlVGltZXIgPSAwLjMyO1xuICAgIHRoaXMuZWxEYW1hZ2VGbGFzaC5zdHlsZS5vcGFjaXR5ID0gJzEnO1xuICAgIGlmICh0aGlzLmRhbWFnZUZsYXNoVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5kYW1hZ2VGbGFzaFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy5kYW1hZ2VGbGFzaFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5lbERhbWFnZUZsYXNoLnN0eWxlLm9wYWNpdHkgPSAnMCc7XG4gICAgICB0aGlzLmRhbWFnZUZsYXNoVGltZXIgPSBudWxsO1xuICAgIH0sIDE2MCk7XG5cbiAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICB0aGlzLnRyaWdnZXJGYWxsR2FtZU92ZXIoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5pbnZ1bG5UaW1lciA9IDEuMzU7XG4gICAgICB0aGlzLmhpdFN0YWdnZXJUaW1lciA9IDAuMzI7XG4gICAgICB0aGlzLnBsYXllclkgPSBNYXRoLm1heCgwLjQsIHRoaXMucGxheWVyWSAtIDEuMzUpO1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jRGVidWdTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyRmFsbEdhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2V0QWN0aXZlU2NyZWVuKCdmYWxsaW5nJyk7XG4gICAgdGhpcy5hdWRpby5zZXRCZ21EdWNrKHRydWUpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnZmFsbF9nYW1lb3ZlcicpO1xuICAgIHRoaXMuZmFsbFZlbFkgPSAyLjY7XG4gICAgdGhpcy5mYWxsVmVsWiA9IDMuODtcbiAgICB0aGlzLmZhbGxUaW1lciA9IDA7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU3VtbWl0Q2xlYXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnBsYXllclkgPSBDTElGRl9DT05TVEFOVFMuU1VNTUlUX0hFSUdIVCArIDAuNDI7XG4gICAgdGhpcy5wbGF5ZXJaID0gLTEuMzU7XG4gICAgdGhpcy5wbGF5ZXJYID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKHRoaXMucGxheWVyWCwgLTIuMiwgMi4yKTtcbiAgICB0aGlzLmNsaW1iZXIuZ3JvdXAucG9zaXRpb24uc2V0KHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZLCB0aGlzLnBsYXllclopO1xuICAgIHRoaXMuY2xpbWJlci5yZXNldFN1bW1pdEFuaW0oKTtcbiAgICB0aGlzLmNsaW1iZXIuc2V0SGl0Rmxhc2goMCk7XG4gICAgdGhpcy5jbGltYmVyLnNldEJsaW5rVmlzaWJsZSh0cnVlKTtcblxuICAgIGlmICh0aGlzLndvcmxkKSB7XG4gICAgICB0aGlzLndvcmxkLmZpbmlzaFRhcGUudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgdGhpcy53b3JsZC51cGRhdGVTdW5Gb2N1cyh0aGlzLnBsYXllclkpO1xuICAgIH1cbiAgICBpZiAodGhpcy5oYXphcmRzKSB7XG4gICAgICB0aGlzLmhhemFyZHMuY2xlYXIoKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuZmluYWxlKSB7XG4gICAgICB0aGlzLmZpbmFsZS5zdGFydCh0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgdGhpcy5wbGF5ZXJaKTtcbiAgICB9XG5cbiAgICAvLyBDZWxlYnJhdG9yeSBnb2xkZW4tcGluayBzdGFnZSBhcnJpdmFsIGZsYXNoXG4gICAgdGhpcy5lbFN1bW1pdEZsYXNoLnN0eWxlLm9wYWNpdHkgPSAnMC43OCc7XG4gICAgaWYgKHRoaXMuc3VtbWl0Rmxhc2hUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnN1bW1pdEZsYXNoVGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnN1bW1pdEZsYXNoVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmVsU3VtbWl0Rmxhc2guc3R5bGUub3BhY2l0eSA9ICcwJztcbiAgICAgIHRoaXMuc3VtbWl0Rmxhc2hUaW1lciA9IG51bGw7XG4gICAgfSwgMTEwKTtcblxuICAgIHRoaXMuYXVkaW8uc2V0QmdtRHVjayh0cnVlKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTdW1taXRGaW5hbGUoKTtcblxuICAgIGNvbnN0IHByZXZCZXN0ID0gdGhpcy5iZXN0UmVjb3Jkc1t0aGlzLmRpZmZpY3VsdHldO1xuICAgIGNvbnN0IGlzTmV3UmVjb3JkID0gcHJldkJlc3QgPT09IG51bGwgfHwgdGhpcy5ydW5UaW1lIDwgcHJldkJlc3Q7XG4gICAgaWYgKGlzTmV3UmVjb3JkKSB7XG4gICAgICB0aGlzLmJlc3RSZWNvcmRzW3RoaXMuZGlmZmljdWx0eV0gPSB0aGlzLnJ1blRpbWU7XG4gICAgICB0aGlzLnJlZnJlc2hCZXN0UmVjb3JkTGFiZWxzKCk7XG4gICAgICB2b2lkIHNhdmVCZXN0UmVjb3Jkcyh0aGlzLmJlc3RSZWNvcmRzKTtcbiAgICB9XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItdGltZScpIS50ZXh0Q29udGVudCA9IGZvcm1hdFRpbWUodGhpcy5ydW5UaW1lKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItbmV3LXJlY29yZCcpIS5zdHlsZS5kaXNwbGF5ID0gaXNOZXdSZWNvcmQgPyAnaW5saW5lLWJsb2NrJyA6ICdub25lJztcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItc2NvcmUnKSEudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsZWFyLWRpZmYnKSEudGV4dENvbnRlbnQgPSBESUZGSUNVTFRJRVNbdGhpcy5kaWZmaWN1bHR5XS5sYWJlbEpwO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbGVhci1saXZlcycpIS50ZXh0Q29udGVudCA9ICdcdTI2NjUnLnJlcGVhdCh0aGlzLmxpdmVzKSArICdcdTI2NjEnLnJlcGVhdChDTElGRl9DT05TVEFOVFMuTUFYX0xJVkVTIC0gdGhpcy5saXZlcyk7XG5cbiAgICB0aGlzLnN1bW1pdEVsYXBzZWQgPSAwO1xuICAgIHRoaXMuY2FtZXJhUm9sbCA9IDA7XG4gICAgdGhpcy5jYW1lcmEudXAuc2V0KDAsIDEsIDApO1xuICAgIC8vIFN0YXJ0IGZyb20gYSBkcmFtYXRpYyBoZXJvIGFuZ2xlIHdpdGggZnVsbCBoZWFkcm9vbSBmb3IgdGhlIGNlbGVicmF0b3J5IGxlYXBcbiAgICBjb25zdCBpbml0QW5nbGUgPSAwLjUyO1xuICAgIGNvbnN0IGluaXRSYWRpdXMgPSB0aGlzLmNhbWVyYS5hc3BlY3QgPCAwLjg1ID8gNS42IDogNC45NTtcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoXG4gICAgICB0aGlzLnBsYXllclggKyBNYXRoLnNpbihpbml0QW5nbGUpICogaW5pdFJhZGl1cyxcbiAgICAgIENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUICsgMi4xLFxuICAgICAgdGhpcy5wbGF5ZXJaICsgTWF0aC5jb3MoaW5pdEFuZ2xlKSAqIGluaXRSYWRpdXMsXG4gICAgKTtcbiAgICB0aGlzLl9jYW1Mb29rQ3VycmVudC5zZXQodGhpcy5wbGF5ZXJYLCBDTElGRl9DT05TVEFOVFMuU1VNTUlUX0hFSUdIVCArIDEuMCwgdGhpcy5wbGF5ZXJaIC0gMC4xKTtcbiAgICB0aGlzLmNhbWVyYS5sb29rQXQodGhpcy5fY2FtTG9va0N1cnJlbnQpO1xuXG4gICAgdGhpcy5zZXRBY3RpdmVTY3JlZW4oJ2NsZWFyJyk7XG4gICAgdGhpcy5zeW5jRGVidWdTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubGl2ZXMgIT09IHRoaXMubGFzdEh1ZExpdmVzKSB7XG4gICAgICB0aGlzLmxhc3RIdWRMaXZlcyA9IHRoaXMubGl2ZXM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZWxIZWFydHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgdGhpcy5lbEhlYXJ0c1tpXS5jbGFzc0xpc3QudG9nZ2xlKCdsb3N0JywgaSA+PSB0aGlzLmxpdmVzKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCB0aW1lclN0ciA9IGZvcm1hdFRpbWUodGhpcy5ydW5UaW1lKTtcbiAgICBpZiAodGltZXJTdHIgIT09IHRoaXMubGFzdEh1ZFRpbWVyKSB7XG4gICAgICB0aGlzLmxhc3RIdWRUaW1lciA9IHRpbWVyU3RyO1xuICAgICAgdGhpcy5lbFRpbWVyLnRleHRDb250ZW50ID0gdGltZXJTdHI7XG4gICAgfVxuXG4gICAgY29uc3QgYWx0RGlzcGxheSA9IE1hdGgubWluKENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hULCBNYXRoLm1heCgwLCB0aGlzLnBsYXllclkpKTtcbiAgICBjb25zdCBhbHRTdHIgPSBgJHthbHREaXNwbGF5LnRvRml4ZWQoMSl9bSAvICR7Q0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFR9bWA7XG4gICAgaWYgKGFsdFN0ciAhPT0gdGhpcy5sYXN0SHVkQWx0KSB7XG4gICAgICB0aGlzLmxhc3RIdWRBbHQgPSBhbHRTdHI7XG4gICAgICB0aGlzLmVsQWx0aXR1ZGUudGV4dENvbnRlbnQgPSBhbHRTdHI7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NvcmUgIT09IHRoaXMubGFzdEh1ZFNjb3JlKSB7XG4gICAgICB0aGlzLmxhc3RIdWRTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICB0aGlzLmVsU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgfVxuXG4gICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChUSFJFRS5NYXRoVXRpbHMuY2xhbXAoYWx0RGlzcGxheSAvIENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hULCAwLCAxKSAqIDEwMDApIC8gMTA7XG4gICAgaWYgKHBjdCAhPT0gdGhpcy5sYXN0SHVkUGN0KSB7XG4gICAgICB0aGlzLmxhc3RIdWRQY3QgPSBwY3Q7XG4gICAgICBjb25zdCByYXRpbyA9IHBjdCAqIDAuMDE7XG4gICAgICB0aGlzLmVsQWx0RmlsbC5zdHlsZS50cmFuc2Zvcm0gPSBgc2NhbGVZKCR7cmF0aW8udG9GaXhlZCg0KX0pYDtcbiAgICAgIHRoaXMuZWxBbHRNYXJrZXIuc3R5bGUuYm90dG9tID0gYCR7TWF0aC5taW4oOTYsIE1hdGgubWF4KDQsIHBjdCkpfSVgO1xuICAgIH1cblxuICAgIGNvbnN0IHJlYWR5ID0gdGhpcy5kb2RnZUNvb2xkb3duIDw9IDA7XG4gICAgaWYgKHJlYWR5ICE9PSB0aGlzLmxhc3RIdWREb2RnZVJlYWR5KSB7XG4gICAgICB0aGlzLmxhc3RIdWREb2RnZVJlYWR5ID0gcmVhZHk7XG4gICAgICB0aGlzLmVsRG9kZ2VQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2Nvb2xpbmcnLCAhcmVhZHkpO1xuICAgICAgdGhpcy5lbERvZGdlUGlsbC50ZXh0Q29udGVudCA9IHJlYWR5ID8gJ1x1NTZERVx1OTA3RiBPSyBbU3BhY2VdJyA6ICdcdTU2REVcdTkwN0ZcdTMwQzFcdTMwRTNcdTMwRkNcdTMwQjhcdTRFMkQuLi4nO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5yZWFkeSkgcmV0dXJuO1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5jbGltYmVyLnVwZGF0ZUFuaW0oJ3RpdGxlJywgZHQsIHRoaXMuZWxhcHNlZCwgMCwgMCwgMCk7XG4gICAgICB0aGlzLmdlbXMudXBkYXRlKGR0LCB0aGlzLmVsYXBzZWQsIGZhbHNlLCB0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgdGhpcy5fbm9vcCwgdGhpcy5fbm9vcCwgdGhpcy5fbm9vcCk7XG4gICAgICBjb25zdCBzd2F5ID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC40NSkgKiAwLjg1O1xuICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC42KSAqIDAuMTI7XG4gICAgICBpZiAodGhpcy5jYW1lcmFNb2RlID09PSAndG9wRG93bicpIHtcbiAgICAgICAgY29uc3QgekRpc3QgPSB0aGlzLmNhbWVyYS5hc3BlY3QgPCAwLjg1ID8gMy45IDogMy4xNTtcbiAgICAgICAgdGhpcy5fdG1wQ2FtVGFyZ2V0LnNldCgwLjk1ICsgc3dheSAqIDAuMjUsIDMuMzUgKyBib2IgKiAwLjQsIHpEaXN0KTtcbiAgICAgICAgdGhpcy5fY2FtTG9va1RhcmdldC5zZXQoMC4wLCAxLjE1LCAxLjIyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHpEaXN0ID0gdGhpcy5jYW1lcmEuYXNwZWN0IDwgMC44NSA/IDUuMSA6IDQuNDU7XG4gICAgICAgIHRoaXMuX3RtcENhbVRhcmdldC5zZXQoc3dheSAqIDAuNjUsIDEuNDggKyBib2IgKiAwLjcsIHpEaXN0KTtcbiAgICAgICAgdGhpcy5fY2FtTG9va1RhcmdldC5zZXQoMCwgMS4xNSwgMS4yNSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5jYW1lcmFTbmFwTmVlZGVkKSB7XG4gICAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLmNvcHkodGhpcy5fdG1wQ2FtVGFyZ2V0KTtcbiAgICAgICAgdGhpcy5fY2FtTG9va0N1cnJlbnQuY29weSh0aGlzLl9jYW1Mb29rVGFyZ2V0KTtcbiAgICAgICAgdGhpcy5jYW1lcmFSb2xsID0gMDtcbiAgICAgICAgdGhpcy5jYW1lcmFTbmFwTmVlZGVkID0gZmFsc2U7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWluKDEsIGR0ICogNy41KTtcbiAgICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24ubGVycCh0aGlzLl90bXBDYW1UYXJnZXQsIGFscGhhKTtcbiAgICAgICAgdGhpcy5fY2FtTG9va0N1cnJlbnQubGVycCh0aGlzLl9jYW1Mb29rVGFyZ2V0LCBhbHBoYSk7XG4gICAgICAgIHRoaXMuY2FtZXJhUm9sbCA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKHRoaXMuY2FtZXJhUm9sbCwgMCwgYWxwaGEpO1xuICAgICAgfVxuICAgICAgdGhpcy5jYW1lcmEudXAuc2V0KE1hdGguc2luKHRoaXMuY2FtZXJhUm9sbCksIE1hdGguY29zKHRoaXMuY2FtZXJhUm9sbCksIDApO1xuICAgICAgdGhpcy5jYW1lcmEubG9va0F0KHRoaXMuX2NhbUxvb2tDdXJyZW50KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwYXVzZWQnKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnY2xlYXInKSB7XG4gICAgICB0aGlzLnN1bW1pdEVsYXBzZWQgKz0gZHQ7XG4gICAgICB0aGlzLmNsaW1iZXIudXBkYXRlQW5pbSgnc3VtbWl0JywgZHQsIHRoaXMuZWxhcHNlZCwgMCwgMCwgMCk7XG4gICAgICB0aGlzLmhhemFyZHMudXBkYXRlKGR0LCB0aGlzLmVsYXBzZWQsIGZhbHNlLCB0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgRElGRklDVUxUSUVTW3RoaXMuZGlmZmljdWx0eV0sIHRoaXMuX25vb3AsIHRoaXMuX25vb3ApO1xuICAgICAgdGhpcy5nZW1zLnVwZGF0ZShkdCwgdGhpcy5lbGFwc2VkLCBmYWxzZSwgdGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclksIHRoaXMuX25vb3AsIHRoaXMuX25vb3AsIHRoaXMuX25vb3ApO1xuXG4gICAgICBpZiAodGhpcy5maW5hbGUpIHtcbiAgICAgICAgY29uc3QgY2Fubm9uRmlyZWQgPSB0aGlzLmZpbmFsZS51cGRhdGUoZHQsIHRoaXMuZWxhcHNlZCk7XG4gICAgICAgIGlmIChjYW5ub25GaXJlZCkge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY29uZmV0dGlfcG9wJyk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U3ludGhTcGFya2xlQXJwZWdnaW8oKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBEeW5hbWljIHR3by1waGFzZSBjb25jZXJ0IGZpbmFsZSBjYW1lcmEgY2hvcmVvZ3JhcGh5OlxuICAgICAgLy8gUGhhc2UgMSAoMC4uMS44cyk6IEhlcm9pYyBzd29vcCBwdWxsaW5nIGJhY2sgdG8gcmV2ZWFsIHBlcmZvcm1lciArIGNhbm5vbnMgKyBnb2xkZW4gYXJjaFxuICAgICAgLy8gUGhhc2UgMiAoMS44cyspOiBHbGFtb3JvdXMgd2lkZSBjb25jZXJ0IGNyYW5lIHN3ZWVwIGtlZXBpbmcganVtcGluZyBwZXJmb3JtZXIgcHJvbWluZW50IGFib3ZlIHRoZSBib3R0b20gY2FyZFxuICAgICAgY29uc3QgaXNQb3J0cmFpdCA9IHRoaXMuY2FtZXJhLmFzcGVjdCA8IDAuODU7XG4gICAgICBjb25zdCBiYXNlUmFkaXVzID0gaXNQb3J0cmFpdCA/IDYuNTUgOiA1Ljc1O1xuICAgICAgY29uc3QgaW50cm9UID0gTWF0aC5taW4oMSwgdGhpcy5zdW1taXRFbGFwc2VkIC8gMS44KTtcbiAgICAgIGNvbnN0IGVhc2VPdXQgPSAxIC0gTWF0aC5wb3coMSAtIGludHJvVCwgMyk7XG5cbiAgICAgIGNvbnN0IG9yYml0QW5nbGUgPVxuICAgICAgICBpbnRyb1QgPCAxXG4gICAgICAgICAgPyBUSFJFRS5NYXRoVXRpbHMubGVycCgwLjUyLCAtMC4zMCwgZWFzZU91dClcbiAgICAgICAgICA6IC0wLjMwICogTWF0aC5jb3MoKHRoaXMuc3VtbWl0RWxhcHNlZCAtIDEuOCkgKiAwLjUyKSArXG4gICAgICAgICAgICBNYXRoLnNpbigodGhpcy5zdW1taXRFbGFwc2VkIC0gMS44KSAqIDAuNDYpICogMC43MjtcbiAgICAgIGNvbnN0IHpvb21CcmVhdGggPSBpbnRyb1QgPCAxID8gMCA6IE1hdGguc2luKCh0aGlzLnN1bW1pdEVsYXBzZWQgLSAxLjgpICogMC43MikgKiAwLjMyO1xuICAgICAgY29uc3QgcmFkaXVzID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAoaXNQb3J0cmFpdCA/IDUuNiA6IDQuOTUsIGJhc2VSYWRpdXMsIGVhc2VPdXQpICsgem9vbUJyZWF0aDtcbiAgICAgIGNvbnN0IGNyYW5lWSA9XG4gICAgICAgIFRIUkVFLk1hdGhVdGlscy5sZXJwKENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUICsgMi4xLCBDTElGRl9DT05TVEFOVFMuU1VNTUlUX0hFSUdIVCArIDIuODUsIGVhc2VPdXQpICtcbiAgICAgICAgTWF0aC5zaW4odGhpcy5zdW1taXRFbGFwc2VkICogMC45NSkgKiAwLjIyO1xuXG4gICAgICBjb25zdCBjYW1YID0gdGhpcy5wbGF5ZXJYICsgTWF0aC5zaW4ob3JiaXRBbmdsZSkgKiByYWRpdXM7XG4gICAgICBjb25zdCBjYW1aID0gdGhpcy5wbGF5ZXJaICsgTWF0aC5jb3Mob3JiaXRBbmdsZSkgKiByYWRpdXM7XG4gICAgICB0aGlzLl90bXBDYW1UYXJnZXQuc2V0KGNhbVgsIGNyYW5lWSwgY2FtWik7XG4gICAgICB0aGlzLl9jYW1Mb29rVGFyZ2V0LnNldChcbiAgICAgICAgdGhpcy5wbGF5ZXJYLFxuICAgICAgICBDTElGRl9DT05TVEFOVFMuU1VNTUlUX0hFSUdIVCArIDEuMDIgKyBNYXRoLnNpbih0aGlzLnN1bW1pdEVsYXBzZWQgKiAxLjEpICogMC4wNixcbiAgICAgICAgdGhpcy5wbGF5ZXJaIC0gMC4xMixcbiAgICAgICk7XG5cbiAgICAgIGNvbnN0IGZvbGxvd0FscGhhID0gTWF0aC5taW4oMSwgZHQgKiA0LjUpO1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24ubGVycCh0aGlzLl90bXBDYW1UYXJnZXQsIGZvbGxvd0FscGhhKTtcbiAgICAgIHRoaXMuX2NhbUxvb2tDdXJyZW50LmxlcnAodGhpcy5fY2FtTG9va1RhcmdldCwgZm9sbG93QWxwaGEpO1xuICAgICAgdGhpcy5jYW1lcmFSb2xsID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAodGhpcy5jYW1lcmFSb2xsLCAwLCBNYXRoLm1pbigxLCBkdCAqIDYpKTtcbiAgICAgIHRoaXMuY2FtZXJhLnVwLnNldChNYXRoLnNpbih0aGlzLmNhbWVyYVJvbGwpLCBNYXRoLmNvcyh0aGlzLmNhbWVyYVJvbGwpLCAwKTtcbiAgICAgIHRoaXMuY2FtZXJhLmxvb2tBdCh0aGlzLl9jYW1Mb29rQ3VycmVudCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZmFsbGluZycgfHwgdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMuZmFsbFRpbWVyICs9IGR0O1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZmFsbGluZycpIHtcbiAgICAgICAgdGhpcy5mYWxsVmVsWSAtPSAxOS41ICogZHQ7XG4gICAgICAgIHRoaXMucGxheWVyWSArPSB0aGlzLmZhbGxWZWxZICogZHQ7XG4gICAgICAgIHRoaXMucGxheWVyWiArPSB0aGlzLmZhbGxWZWxaICogZHQ7XG4gICAgICAgIHRoaXMuY2xpbWJlci5ncm91cC5wb3NpdGlvbi5zZXQodGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclksIHRoaXMucGxheWVyWik7XG4gICAgICAgIHRoaXMuY2xpbWJlci51cGRhdGVBbmltKCdmYWxsaW5nJywgZHQsIHRoaXMuZWxhcHNlZCwgMCwgMCwgMCk7XG5cbiAgICAgICAgY29uc3Qgc2FmZUNhbVkgPSBNYXRoLm1heCg0LjUsIHRoaXMucGxheWVyWSArIDQuMik7XG4gICAgICAgIHRoaXMuX3RtcENhbVRhcmdldC5zZXQodGhpcy5wbGF5ZXJYICogMC40NSwgc2FmZUNhbVksIE1hdGgubWluKDE2LCB0aGlzLnBsYXllclogKyA4LjUpKTtcbiAgICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24ubGVycCh0aGlzLl90bXBDYW1UYXJnZXQsIE1hdGgubWluKDEsIGR0ICogNCkpO1xuICAgICAgICB0aGlzLmNhbWVyYVJvbGwgPSBUSFJFRS5NYXRoVXRpbHMubGVycCh0aGlzLmNhbWVyYVJvbGwsIDAsIE1hdGgubWluKDEsIGR0ICogNSkpO1xuICAgICAgICB0aGlzLmNhbWVyYS51cC5zZXQoTWF0aC5zaW4odGhpcy5jYW1lcmFSb2xsKSwgTWF0aC5jb3ModGhpcy5jYW1lcmFSb2xsKSwgMCk7XG4gICAgICAgIHRoaXMuY2FtZXJhLmxvb2tBdCh0aGlzLnBsYXllclggKiAwLjQsIE1hdGgubWF4KDIuMCwgdGhpcy5wbGF5ZXJZICsgMS4yKSwgMCk7XG5cbiAgICAgICAgaWYgKHRoaXMuZmFsbFRpbWVyID49IDEuMTUpIHtcbiAgICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tc2NvcmUnKSEudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWFsdGl0dWRlJykhLnRleHRDb250ZW50ID1cbiAgICAgICAgICAgIGAke3RoaXMucGVha0FsdGl0dWRlLnRvRml4ZWQoMSl9bSAvICR7Q0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFR9bWA7XG4gICAgICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXRpbWUnKSEudGV4dENvbnRlbnQgPSBmb3JtYXRUaW1lKHRoaXMucnVuVGltZSk7XG4gICAgICAgICAgdGhpcy5zZXRBY3RpdmVTY3JlZW4oJ2dhbWVvdmVyJyk7XG4gICAgICAgICAgdGhpcy5zeW5jRGVidWdTdGF0ZSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmhhemFyZHMudXBkYXRlKGR0LCB0aGlzLmVsYXBzZWQsIGZhbHNlLCB0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgRElGRklDVUxUSUVTW3RoaXMuZGlmZmljdWx0eV0sIHRoaXMuX25vb3AsIHRoaXMuX25vb3ApO1xuICAgICAgdGhpcy5nZW1zLnVwZGF0ZShkdCwgdGhpcy5lbGFwc2VkLCBmYWxzZSwgdGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclksIHRoaXMuX25vb3AsIHRoaXMuX25vb3AsIHRoaXMuX25vb3ApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vID09PT09PT09PT09PT09PT09IEFDVElWRSBHQU1FUExBWSAoJ3BsYXlpbmcnKSA9PT09PT09PT09PT09PT09PVxuICAgIHRoaXMucnVuVGltZSArPSBkdDtcblxuICAgIGNvbnN0IGlucHV0ID0gdGhpcy5nZXRNb3ZlbWVudElucHV0KCk7XG4gICAgY29uc3QgaXggPSBpbnB1dC5peDtcbiAgICBjb25zdCBpeSA9IGlucHV0Lml5O1xuICAgIGlmIChpbnB1dC5kb2RnZVByZXNzZWQpIHtcbiAgICAgIHRoaXMudHJ5U2lkZVN0ZXAoKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5kb2RnZUNvb2xkb3duID4gMCkgdGhpcy5kb2RnZUNvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5kb2RnZUNvb2xkb3duIC0gZHQpO1xuICAgIGlmICh0aGlzLmludnVsblRpbWVyID4gMCkgdGhpcy5pbnZ1bG5UaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuaW52dWxuVGltZXIgLSBkdCk7XG4gICAgaWYgKHRoaXMuaGl0U3RhZ2dlclRpbWVyID4gMCkgdGhpcy5oaXRTdGFnZ2VyVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmhpdFN0YWdnZXJUaW1lciAtIGR0KTtcbiAgICBpZiAodGhpcy5zaGFrZVRpbWVyID4gMCkgdGhpcy5zaGFrZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWVyIC0gZHQpO1xuXG4gICAgY29uc3QgY2xpbWJTcGVlZFVwID0gNC42NTtcbiAgICBjb25zdCBjbGltYlNwZWVkRG93biA9IDMuMjtcbiAgICBjb25zdCBsYXRlcmFsU3BlZWQgPSA1LjQ7XG4gICAgY29uc3QgZG9kZ2VTcGVlZCA9IDEzLjg7XG5cbiAgICBsZXQgdGFyZ2V0VnggPSAwO1xuICAgIGxldCB0YXJnZXRWeSA9IDA7XG5cbiAgICBpZiAodGhpcy5oaXRTdGFnZ2VyVGltZXIgPiAwKSB7XG4gICAgICB0YXJnZXRWeCA9IDA7XG4gICAgICB0YXJnZXRWeSA9IDA7XG4gICAgfSBlbHNlIGlmICh0aGlzLmRvZGdlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmRvZGdlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmRvZGdlVGltZXIgLSBkdCk7XG4gICAgICB0YXJnZXRWeCA9IHRoaXMuZG9kZ2VEaXIgKiBkb2RnZVNwZWVkO1xuICAgICAgdGFyZ2V0VnkgPSBpeSA+IDAgPyBjbGltYlNwZWVkVXAgKiAwLjQ1IDogMDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGFyZ2V0VnggPSBpeCAqIGxhdGVyYWxTcGVlZDtcbiAgICAgIHRhcmdldFZ5ID0gaXkgPj0gMCA/IGl5ICogY2xpbWJTcGVlZFVwIDogaXkgKiBjbGltYlNwZWVkRG93bjtcbiAgICB9XG5cbiAgICBjb25zdCBhY2NlbCA9IHRoaXMuZG9kZ2VUaW1lciA+IDAgPyAyOCA6IDE2O1xuICAgIHRoaXMudnggPSBUSFJFRS5NYXRoVXRpbHMubGVycCh0aGlzLnZ4LCB0YXJnZXRWeCwgTWF0aC5taW4oMSwgZHQgKiBhY2NlbCkpO1xuICAgIHRoaXMudnkgPSBUSFJFRS5NYXRoVXRpbHMubGVycCh0aGlzLnZ5LCB0YXJnZXRWeSwgTWF0aC5taW4oMSwgZHQgKiBhY2NlbCkpO1xuXG4gICAgdGhpcy5wbGF5ZXJYID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKFxuICAgICAgdGhpcy5wbGF5ZXJYICsgdGhpcy52eCAqIGR0LFxuICAgICAgLUNMSUZGX0NPTlNUQU5UUy5IQUxGX1BMQVlfV0lEVEgsXG4gICAgICBDTElGRl9DT05TVEFOVFMuSEFMRl9QTEFZX1dJRFRILFxuICAgICk7XG4gICAgdGhpcy5wbGF5ZXJZID0gTWF0aC5tYXgoMC40LCB0aGlzLnBsYXllclkgKyB0aGlzLnZ5ICogZHQpO1xuICAgIGlmICh0aGlzLnBsYXllclkgPiB0aGlzLnBlYWtBbHRpdHVkZSkge1xuICAgICAgdGhpcy5wZWFrQWx0aXR1ZGUgPSBNYXRoLm1pbihDTElGRl9DT05TVEFOVFMuU1VNTUlUX0hFSUdIVCwgdGhpcy5wbGF5ZXJZKTtcbiAgICB9XG5cbiAgICB0aGlzLmNsaW1iZXIuZ3JvdXAucG9zaXRpb24uc2V0KHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZLCB0aGlzLnBsYXllclopO1xuICAgIHRoaXMud29ybGQudXBkYXRlU3VuRm9jdXModGhpcy5wbGF5ZXJZKTtcblxuICAgIGlmICh0aGlzLmhpdFN0YWdnZXJUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuY2xpbWJlci5zZXRIaXRGbGFzaCgwLjg1KTtcbiAgICAgIHRoaXMuY2xpbWJlci5zZXRCbGlua1Zpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmludnVsblRpbWVyID4gMCkge1xuICAgICAgdGhpcy5jbGltYmVyLnNldEhpdEZsYXNoKDApO1xuICAgICAgdGhpcy5jbGltYmVyLnNldEJsaW5rVmlzaWJsZShNYXRoLmZsb29yKHRoaXMuZWxhcHNlZCAqIDE4KSAlIDIgPT09IDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNsaW1iZXIuc2V0SGl0Rmxhc2goMCk7XG4gICAgICB0aGlzLmNsaW1iZXIuc2V0QmxpbmtWaXNpYmxlKHRydWUpO1xuICAgIH1cblxuICAgIGNvbnN0IGFuaW1Nb2RlOiBDbGltYmVyQW5pbU1vZGUgPSB0aGlzLmhpdFN0YWdnZXJUaW1lciA+IDAgPyAnaGl0JyA6ICdjbGltYmluZyc7XG4gICAgY29uc3QgbW92ZU1hZyA9IE1hdGguaHlwb3QodGhpcy52eCwgdGhpcy52eSk7XG4gICAgY29uc3Qgc3RlcHBlZCA9IHRoaXMuY2xpbWJlci51cGRhdGVBbmltKFxuICAgICAgYW5pbU1vZGUsXG4gICAgICBkdCxcbiAgICAgIHRoaXMuZWxhcHNlZCxcbiAgICAgIG1vdmVNYWcsXG4gICAgICB0aGlzLnZ4LFxuICAgICAgdGhpcy5kb2RnZVRpbWVyID4gMCA/IHRoaXMuZG9kZ2VEaXIgOiAwLFxuICAgICAgdGhpcy5jYW1lcmFNb2RlID09PSAndG9wRG93bicsXG4gICAgICB0aGlzLmNhbWVyYVNuYXBOZWVkZWQsXG4gICAgKTtcbiAgICBpZiAoc3RlcHBlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGltYl9zdGVwJyk7XG4gICAgfVxuXG4gICAgY29uc3QgZGlmZkNmZyA9IERJRkZJQ1VMVElFU1t0aGlzLmRpZmZpY3VsdHldO1xuICAgIHRoaXMuaGF6YXJkcy51cGRhdGUoXG4gICAgICBkdCxcbiAgICAgIHRoaXMuZWxhcHNlZCxcbiAgICAgIHRydWUsXG4gICAgICB0aGlzLnBsYXllclgsXG4gICAgICB0aGlzLnBsYXllclksXG4gICAgICBkaWZmQ2ZnLFxuICAgICAgdGhpcy5fb25XYXJuLFxuICAgICAgdGhpcy5fb25IaXQsXG4gICAgKTtcblxuICAgIHRoaXMuZ2Vtcy51cGRhdGUoXG4gICAgICBkdCxcbiAgICAgIHRoaXMuZWxhcHNlZCxcbiAgICAgIHRoaXMuc2NyZWVuID09PSAncGxheWluZycsXG4gICAgICB0aGlzLnBsYXllclgsXG4gICAgICB0aGlzLnBsYXllclksXG4gICAgICB0aGlzLl9vbkdlbUNvbGxlY3RlZCxcbiAgICAgIHRoaXMuX29uTW9sZVBvcCxcbiAgICAgIHRoaXMuX29uSGl0LFxuICAgICk7XG5cbiAgICBpZiAodGhpcy5wbGF5ZXJZID49IENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUKSB7XG4gICAgICB0aGlzLnRyaWdnZXJTdW1taXRDbGVhcigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHNoYWtlWCA9IHRoaXMuc2hha2VUaW1lciA+IDAgPyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ1IDogMDtcbiAgICBjb25zdCBzaGFrZVkgPSB0aGlzLnNoYWtlVGltZXIgPiAwID8gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40NSA6IDA7XG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IHRoaXMuY2FtZXJhLmFzcGVjdCA8IDAuODU7XG5cbiAgICBpZiAodGhpcy5jYW1lcmFNb2RlID09PSAndG9wRG93bicpIHtcbiAgICAgIC8vIERyYW1hdGljIGhpZ2gtYW5nbGUgLyB0b3AtZG93biBjbG9zZS11cCBmcmFtaW5nIHRoZSBjbGltYmVyIHByb21pbmVudGx5XG4gICAgICAvLyB3aGlsZSBrZWVwaW5nIGluY29taW5nIGZhbGxpbmcgcm9ja3MgYW5kIHdhcm5pbmcgYmVhbXMgcmVhZGFibGUuXG4gICAgICBjb25zdCBkZXNpcmVkQ2FtWCA9IHRoaXMucGxheWVyWCAqIDAuODYgKyAwLjc4ICsgc2hha2VYO1xuICAgICAgY29uc3QgZGVzaXJlZENhbVkgPSB0aGlzLnBsYXllclkgKyAoaXNQb3J0cmFpdCA/IDQuMDUgOiAzLjU1KSArIHNoYWtlWTtcbiAgICAgIGNvbnN0IGRlc2lyZWRDYW1aID0gaXNQb3J0cmFpdCA/IDMuMiA6IDIuNjU7XG4gICAgICB0aGlzLl90bXBDYW1UYXJnZXQuc2V0KGRlc2lyZWRDYW1YLCBkZXNpcmVkQ2FtWSwgZGVzaXJlZENhbVopO1xuICAgICAgdGhpcy5fY2FtTG9va1RhcmdldC5zZXQodGhpcy5wbGF5ZXJYICogMC44NCArIDAuMDgsIHRoaXMucGxheWVyWSArIDAuNjAsIDAuNDApO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBkZXNpcmVkQ2FtWCA9IHRoaXMucGxheWVyWCAqIDAuNzIgKyBzaGFrZVg7XG4gICAgICBjb25zdCBkZXNpcmVkQ2FtWSA9IHRoaXMucGxheWVyWSArIDEuMDUgKyBzaGFrZVk7XG4gICAgICBjb25zdCBkZXNpcmVkQ2FtWiA9IGlzUG9ydHJhaXQgPyA3LjUgOiA2LjE7XG4gICAgICB0aGlzLl90bXBDYW1UYXJnZXQuc2V0KGRlc2lyZWRDYW1YLCBkZXNpcmVkQ2FtWSwgZGVzaXJlZENhbVopO1xuICAgICAgdGhpcy5fY2FtTG9va1RhcmdldC5zZXQodGhpcy5wbGF5ZXJYICogMC42NSwgdGhpcy5wbGF5ZXJZICsgMi4zNSwgMC4yNSk7XG4gICAgfVxuXG4gICAgY29uc3QgdGFyZ2V0Um9sbCA9IHRoaXMuY2FtZXJhTW9kZSA9PT0gJ3RvcERvd24nID8gTWF0aC5QSSA6IDA7XG4gICAgaWYgKHRoaXMuY2FtZXJhU25hcE5lZWRlZCkge1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24uY29weSh0aGlzLl90bXBDYW1UYXJnZXQpO1xuICAgICAgdGhpcy5fY2FtTG9va0N1cnJlbnQuY29weSh0aGlzLl9jYW1Mb29rVGFyZ2V0KTtcbiAgICAgIHRoaXMuY2FtZXJhUm9sbCA9IHRhcmdldFJvbGw7XG4gICAgICB0aGlzLmNhbWVyYVNuYXBOZWVkZWQgPSBmYWxzZTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1pbigxLCBkdCAqIDcpO1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24ubGVycCh0aGlzLl90bXBDYW1UYXJnZXQsIGFscGhhKTtcbiAgICAgIHRoaXMuX2NhbUxvb2tDdXJyZW50LmxlcnAodGhpcy5fY2FtTG9va1RhcmdldCwgYWxwaGEpO1xuICAgICAgdGhpcy5jYW1lcmFSb2xsID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAodGhpcy5jYW1lcmFSb2xsLCB0YXJnZXRSb2xsLCBhbHBoYSk7XG4gICAgfVxuICAgIHRoaXMuY2FtZXJhLnVwLnNldChNYXRoLnNpbih0aGlzLmNhbWVyYVJvbGwpLCBNYXRoLmNvcyh0aGlzLmNhbWVyYVJvbGwpLCAwKTtcbiAgICB0aGlzLmNhbWVyYS5sb29rQXQodGhpcy5fY2FtTG9va0N1cnJlbnQpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKHRpbWU/OiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gICAgdGhpcy50aW1lci51cGRhdGUodGltZSk7XG4gICAgY29uc3QgcmF3RHQgPSBNYXRoLm1pbih0aGlzLnRpbWVyLmdldERlbHRhKCksIDAuMDUpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGF1c2VkJykge1xuICAgICAgaWYgKHRoaXMubmVlZHNQYXVzZVJlbmRlcikge1xuICAgICAgICB0aGlzLm5lZWRzUGF1c2VSZW5kZXIgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zY2VuZSwgdGhpcy5jYW1lcmEpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEZpeGVkLXRpbWVzdGVwIGFjY3VtdWxhdG9yIHdpdGggc3Vic3RlcCBjYXAgc28gc2xvdyBmcmFtZXMgbmV2ZXIgc3BpcmFsXG4gICAgdGhpcy5hY2N1bXVsYXRvciArPSByYXdEdDtcbiAgICBsZXQgc3RlcHMgPSAwO1xuICAgIHdoaWxlICh0aGlzLmFjY3VtdWxhdG9yID49IEZJWEVEX0RUICYmIHN0ZXBzIDwgTUFYX1NVQlNURVBTKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKEZJWEVEX0RUKTtcbiAgICAgIHRoaXMuYWNjdW11bGF0b3IgLT0gRklYRURfRFQ7XG4gICAgICBzdGVwcysrO1xuICAgIH1cbiAgICBpZiAoc3RlcHMgPT09IE1BWF9TVUJTVEVQUykge1xuICAgICAgdGhpcy5hY2N1bXVsYXRvciA9IDA7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGFtYmllbnQgYmFja2dyb3VuZCwgSFVELCBhbmQgZGVidWcgc3RhdGUgb25jZSBwZXIgcmVuZGVyZWQgZnJhbWUgKG5vdCBwZXIgc3Vic3RlcClcbiAgICBpZiAodGhpcy5yZWFkeSkge1xuICAgICAgdGhpcy53b3JsZC51cGRhdGUocmF3RHQsIHRoaXMuZWxhcHNlZCk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgICAgICB0aGlzLnN5bmNEZWJ1Z1N0YXRlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zY2VuZSwgdGhpcy5jYW1lcmEpO1xuICB9O1xuXG4gIHByaXZhdGUgc3luY0RlYnVnU3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIGNvbnN0IHN0ID0gd2luZG93LmdhbWUuc3RhdGU7XG4gICAgc3Quc2NyZWVuID1cbiAgICAgIHRoaXMuc2NyZWVuID09PSAndGl0bGUnXG4gICAgICAgID8gJ3RpdGxlJ1xuICAgICAgICA6IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInIHx8IHRoaXMuc2NyZWVuID09PSAnY2xlYXInXG4gICAgICAgICAgPyAnZ2FtZW92ZXInXG4gICAgICAgICAgOiAncGxheWluZyc7XG4gICAgc3QuaW50ZXJuYWxTY3JlZW4gPSB0aGlzLnNjcmVlbjtcbiAgICBzdC5kaWZmaWN1bHR5ID0gdGhpcy5kaWZmaWN1bHR5O1xuICAgIHN0LmNhbWVyYU1vZGUgPSB0aGlzLmNhbWVyYU1vZGU7XG4gICAgc3Quc2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgIHN0LmxpdmVzID0gdGhpcy5saXZlcztcbiAgICBzdC50aW1lID0gTWF0aC5yb3VuZCh0aGlzLnJ1blRpbWUgKiAxMDApIC8gMTAwO1xuICAgIHN0LmFsdGl0dWRlID0gTWF0aC5yb3VuZCh0aGlzLnBsYXllclkgKiAxMDApIC8gMTAwO1xuICAgIHN0LnN1bW1pdEhlaWdodCA9IENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUO1xuICAgIHN0LmFjdGl2ZVJvY2tzID0gdGhpcy5oYXphcmRzID8gdGhpcy5oYXphcmRzLmhhemFyZHMubGVuZ3RoIDogMDtcbiAgICBzdC5nZW1zQ29sbGVjdGVkID0gdGhpcy5nZW1zID8gdGhpcy5nZW1zLmdlbXNDb2xsZWN0ZWQgOiAwO1xuICAgIHN0LnRvdGFsR2VtcyA9IHRoaXMuZ2VtcyA/IHRoaXMuZ2Vtcy50b3RhbEdlbXMgOiAwO1xuICAgIHN0LmFjdGl2ZU1vbGVzID0gdGhpcy5nZW1zID8gdGhpcy5nZW1zLmFjdGl2ZVBvcHBlZE1vbGVzIDogMDtcbiAgICBzdC5hdmF0YXJOYW1lID0gdGhpcy5jbGltYmVyLmF2YXRhck5hbWU7XG4gICAgc3QuaXNDdXN0b21BdmF0YXIgPSB0aGlzLmNsaW1iZXIuaXNDdXN0b21BdmF0YXI7XG5cbiAgICBjb25zdCBwID0gc3QucGxheWVyO1xuICAgIHAueCA9IE1hdGgucm91bmQodGhpcy5wbGF5ZXJYICogMTAwKSAvIDEwMDtcbiAgICBwLnkgPSBNYXRoLnJvdW5kKHRoaXMucGxheWVyWSAqIDEwMCkgLyAxMDA7XG4gICAgcC56ID0gTWF0aC5yb3VuZCh0aGlzLnBsYXllclogKiAxMDApIC8gMTAwO1xuICAgIHAuZG9kZ2luZyA9IHRoaXMuZG9kZ2VUaW1lciA+IDA7XG4gICAgcC5pbnZ1bG5lcmFibGUgPSB0aGlzLmludnVsblRpbWVyID4gMDtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJEZWJ1Z0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgICAgaW50ZXJuYWxTY3JlZW46ICd0aXRsZScsXG4gICAgICAgIGRpZmZpY3VsdHk6IHRoaXMuZGlmZmljdWx0eSxcbiAgICAgICAgY2FtZXJhTW9kZTogdGhpcy5jYW1lcmFNb2RlLFxuICAgICAgICBzY29yZTogMCxcbiAgICAgICAgbGl2ZXM6IENMSUZGX0NPTlNUQU5UUy5NQVhfTElWRVMsXG4gICAgICAgIHRpbWU6IDAsXG4gICAgICAgIGFsdGl0dWRlOiAwLFxuICAgICAgICBzdW1taXRIZWlnaHQ6IENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hULFxuICAgICAgICBhY3RpdmVSb2NrczogMCxcbiAgICAgICAgZ2Vtc0NvbGxlY3RlZDogMCxcbiAgICAgICAgdG90YWxHZW1zOiAwLFxuICAgICAgICBhY3RpdmVNb2xlczogMCxcbiAgICAgICAgYXZhdGFyTmFtZTogdGhpcy5jbGltYmVyLmF2YXRhck5hbWUsXG4gICAgICAgIGlzQ3VzdG9tQXZhdGFyOiBmYWxzZSxcbiAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAsIHo6IDAsIGRvZGdpbmc6IGZhbHNlLCBpbnZ1bG5lcmFibGU6IGZhbHNlIH0sXG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3Qgc3RlcER0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKHN0ZXBEdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zY2VuZSwgdGhpcy5jYW1lcmEpO1xuICAgICAgICB0aGlzLnN5bmNEZWJ1Z1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHRoaXMucGF1c2VHYW1lKCksXG4gICAgICByZXN1bWU6ICgpID0+IHRoaXMucmVzdW1lR2FtZSgpLFxuICAgICAgc3RhcnQ6IChkaWZmPzogRGlmZmljdWx0eUlkKSA9PiB0aGlzLnN0YXJ0UnVuKGRpZmYpLFxuICAgICAgcmV0dXJuVG9UaXRsZTogKCkgPT4gdGhpcy5yZXR1cm5Ub1RpdGxlKCksXG4gICAgICBzZXREaWZmaWN1bHR5OiAoZGlmZjogRGlmZmljdWx0eUlkKSA9PiB0aGlzLnNldERpZmZpY3VsdHkoZGlmZiksXG4gICAgICBzZXRDYW1lcmFNb2RlOiAobW9kZTogQ2FtZXJhTW9kZSkgPT4ge1xuICAgICAgICB0aGlzLnNldENhbWVyYU1vZGUobW9kZSwgZmFsc2UpO1xuICAgICAgICB0aGlzLmNhbWVyYVNuYXBOZWVkZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKEZJWEVEX0RUKTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zY2VuZSwgdGhpcy5jYW1lcmEpO1xuICAgICAgfSxcbiAgICAgIHRvZ2dsZUNhbWVyYU1vZGU6ICgpID0+IHtcbiAgICAgICAgY29uc3QgbmV4dCA9IHRoaXMudG9nZ2xlQ2FtZXJhTW9kZSgpO1xuICAgICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLnNjZW5lLCB0aGlzLmNhbWVyYSk7XG4gICAgICAgIHJldHVybiBuZXh0O1xuICAgICAgfSxcbiAgICAgIHJlYWNoU3VtbWl0OiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy5wbGF5ZXJZID0gQ0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFQ7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyU3VtbWl0Q2xlYXIoKTtcbiAgICAgICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLnNjZW5lLCB0aGlzLmNhbWVyYSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICB0cmlnZ2VySGl0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuaW52dWxuVGltZXIgPSAwO1xuICAgICAgICB0aGlzLmFwcGx5Um9ja0hpdCgpO1xuICAgICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLnNjZW5lLCB0aGlzLmNhbWVyYSk7XG4gICAgICB9LFxuICAgICAgcmVzZXRBdmF0YXI6ICgpID0+IHRoaXMucmVzZXRBdmF0YXIoKSxcbiAgICAgIGxvYWRBdmF0YXJGcm9tQnVmZmVyOiAoYnVmZmVyOiBBcnJheUJ1ZmZlciwgZmlsZU5hbWU6IHN0cmluZykgPT5cbiAgICAgICAgdGhpcy5sb2FkQXZhdGFyRnJvbUJ1ZmZlcihidWZmZXIsIGZpbGVOYW1lKSxcbiAgICB9O1xuICB9XG59XG5cbm5ldyBTdW1taXRTdGFyR2FtZSgpO1xuIiwgImltcG9ydCB7IEhvd2wsIEhvd2xlciB9IGZyb20gJ2hvd2xlcic7XG5cbnR5cGUgU2Z4S2V5ID1cbiAgfCAnY2xpbWJfc3RlcCdcbiAgfCAnc2lkZXN0ZXAnXG4gIHwgJ3dhcm5pbmcnXG4gIHwgJ3JvY2tfaGl0J1xuICB8ICdmYWxsX2dhbWVvdmVyJ1xuICB8ICdzdW1taXRfZmFuZmFyZSdcbiAgfCAnc3VtbWl0X2NoZWVyJ1xuICB8ICdjb25mZXR0aV9wb3AnXG4gIHwgJ3VpX2NsaWNrJ1xuICB8ICdnZW1fcGlja3VwJ1xuICB8ICdtb2xlX3BvcCc7XG5cbmV4cG9ydCBjbGFzcyBBdWRpb01hbmFnZXIge1xuICBwcml2YXRlIGJnbTogSG93bCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNmeDogUGFydGlhbDxSZWNvcmQ8U2Z4S2V5LCBIb3dsPj4gPSB7fTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIG11dGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtV2FudGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFdhcm5pbmdUaW1lID0gMDtcbiAgcHJpdmF0ZSBsYXN0TW9sZVBvcFRpbWUgPSAwO1xuICBwcml2YXRlIGZpbmFsZVRpbWVvdXRzOiBudW1iZXJbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYmdtID0gbmV3IEhvd2woe1xuICAgICAgc3JjOiBbJ2Fzc2V0cy9hdWRpby9iZ21fY2xpbWIubXAzJ10sXG4gICAgICBsb29wOiB0cnVlLFxuICAgICAgdm9sdW1lOiAwLjM4LFxuICAgICAgcHJlbG9hZDogdHJ1ZSxcbiAgICB9KTtcblxuICAgIGNvbnN0IHNmeENvbmZpZzogUmVjb3JkPFNmeEtleSwgeyBzcmM6IHN0cmluZzsgdm9sdW1lOiBudW1iZXIgfT4gPSB7XG4gICAgICBjbGltYl9zdGVwOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9jbGltYl9zdGVwLndhdicsIHZvbHVtZTogMC4zNiB9LFxuICAgICAgc2lkZXN0ZXA6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL3NpZGVzdGVwLndhdicsIHZvbHVtZTogMC41NSB9LFxuICAgICAgd2FybmluZzogeyBzcmM6ICdhc3NldHMvYXVkaW8vd2FybmluZy53YXYnLCB2b2x1bWU6IDAuMzQgfSxcbiAgICAgIHJvY2tfaGl0OiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9yb2NrX2hpdC53YXYnLCB2b2x1bWU6IDAuNzIgfSxcbiAgICAgIGZhbGxfZ2FtZW92ZXI6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL2ZhbGxfZ2FtZW92ZXIud2F2Jywgdm9sdW1lOiAwLjY1IH0sXG4gICAgICBzdW1taXRfZmFuZmFyZTogeyBzcmM6ICdhc3NldHMvYXVkaW8vc3VtbWl0X2ZhbmZhcmUud2F2Jywgdm9sdW1lOiAwLjgwIH0sXG4gICAgICBzdW1taXRfY2hlZXI6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL3N1bW1pdF9jaGVlci5tcDMnLCB2b2x1bWU6IDAuNjggfSxcbiAgICAgIGNvbmZldHRpX3BvcDogeyBzcmM6ICdhc3NldHMvYXVkaW8vY29uZmV0dGlfcG9wLndhdicsIHZvbHVtZTogMC42MiB9LFxuICAgICAgdWlfY2xpY2s6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsIHZvbHVtZTogMC40NSB9LFxuICAgICAgZ2VtX3BpY2t1cDogeyBzcmM6ICdhc3NldHMvYXVkaW8vZ2VtX3BpY2t1cC53YXYnLCB2b2x1bWU6IDAuNjIgfSxcbiAgICAgIG1vbGVfcG9wOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9tb2xlX3BvcC53YXYnLCB2b2x1bWU6IDAuNDYgfSxcbiAgICB9O1xuXG4gICAgZm9yIChjb25zdCBrZXkgb2YgT2JqZWN0LmtleXMoc2Z4Q29uZmlnKSBhcyBTZnhLZXlbXSkge1xuICAgICAgY29uc3QgY2ZnID0gc2Z4Q29uZmlnW2tleV07XG4gICAgICB0aGlzLnNmeFtrZXldID0gbmV3IEhvd2woe1xuICAgICAgICBzcmM6IFtjZmcuc3JjXSxcbiAgICAgICAgdm9sdW1lOiBjZmcudm9sdW1lLFxuICAgICAgICBwcmVsb2FkOiB0cnVlLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9jaygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBpZiAoSG93bGVyLmN0eCAmJiBIb3dsZXIuY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICB2b2lkIEhvd2xlci5jdHgucmVzdW1lKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgYXVkaW8gY29udGV4dCByZXN1bWUgZXJyb3JzXG4gICAgfVxuICAgIGlmICh0aGlzLmJnbVdhbnRlZCAmJiB0aGlzLmJnbSAmJiAhdGhpcy5iZ20ucGxheWluZygpICYmICF0aGlzLm11dGVkKSB7XG4gICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYmdtV2FudGVkID0gdHJ1ZTtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgdGhpcy5tdXRlZCB8fCAhdGhpcy5iZ20pIHJldHVybjtcbiAgICBpZiAoIXRoaXMuYmdtLnBsYXlpbmcoKSkge1xuICAgICAgdGhpcy5iZ20udm9sdW1lKDAuMzgpO1xuICAgICAgdGhpcy5iZ20ucGxheSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdG9wQmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYmdtV2FudGVkID0gZmFsc2U7XG4gICAgaWYgKHRoaXMuYmdtICYmIHRoaXMuYmdtLnBsYXlpbmcoKSkge1xuICAgICAgdGhpcy5iZ20uc3RvcCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRCZ21EdWNrKGR1Y2tlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ20pIHJldHVybjtcbiAgICB0aGlzLmJnbS52b2x1bWUoZHVja2VkID8gMC4xNCA6IDAuMzgpO1xuICB9XG5cbiAgcHVibGljIHBsYXkoa2V5OiBTZnhLZXkpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgdGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIGlmIChrZXkgPT09ICd3YXJuaW5nJykge1xuICAgICAgY29uc3Qgbm93ID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICBpZiAobm93IC0gdGhpcy5sYXN0V2FybmluZ1RpbWUgPCAyNjApIHJldHVybjtcbiAgICAgIHRoaXMubGFzdFdhcm5pbmdUaW1lID0gbm93O1xuICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnbW9sZV9wb3AnKSB7XG4gICAgICBjb25zdCBub3cgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIGlmIChub3cgLSB0aGlzLmxhc3RNb2xlUG9wVGltZSA8IDE4MCkgcmV0dXJuO1xuICAgICAgdGhpcy5sYXN0TW9sZVBvcFRpbWUgPSBub3c7XG4gICAgfVxuICAgIGNvbnN0IHNvdW5kID0gdGhpcy5zZnhba2V5XTtcbiAgICBpZiAoc291bmQpIHtcbiAgICAgIHNvdW5kLnBsYXkoKTtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogVHJpZ2dlcnMgdGhlIGZ1bGwgY29uY2VydC1maW5hbGUgYXVkaW8gY2VsZWJyYXRpb246XG4gICAqIHRyaXVtcGhhbnQgZmFuZmFyZSArIGVuZXJnZXRpYyBjcm93ZCBjaGVlcmluZyAmIGFwcGxhdXNlICsgdHdpbiBzdGFnZSBjb25mZXR0aSBjYW5ub24gYmxhc3RzXG4gICAqICsgc3BhcmtsaW5nIFdlYkF1ZGlvIGNoaW1lIHNoaW1tZXIuXG4gICAqL1xuICBwdWJsaWMgcGxheVN1bW1pdEZpbmFsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3BTdW1taXRGaW5hbGUoKTtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgdGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIHRoaXMucGxheSgnc3VtbWl0X2ZhbmZhcmUnKTtcbiAgICB0aGlzLnBsYXkoJ3N1bW1pdF9jaGVlcicpO1xuICAgIHRoaXMucGxheSgnY29uZmV0dGlfcG9wJyk7XG4gICAgdGhpcy5wbGF5U3ludGhTcGFya2xlQXJwZWdnaW8oKTtcblxuICAgIGNvbnN0IHQxID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLm11dGVkKSB0aGlzLnBsYXkoJ2NvbmZldHRpX3BvcCcpO1xuICAgIH0sIDIyMCk7XG4gICAgY29uc3QgdDIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMubXV0ZWQpIHRoaXMucGxheVN5bnRoU3BhcmtsZUFycGVnZ2lvKCk7XG4gICAgfSwgOTIwKTtcbiAgICB0aGlzLmZpbmFsZVRpbWVvdXRzLnB1c2godDEsIHQyKTtcbiAgfVxuXG4gIHB1YmxpYyBzdG9wU3VtbWl0RmluYWxlKCk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5maW5hbGVUaW1lb3V0cy5sZW5ndGg7IGkrKykge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmZpbmFsZVRpbWVvdXRzW2ldKTtcbiAgICB9XG4gICAgdGhpcy5maW5hbGVUaW1lb3V0cy5sZW5ndGggPSAwO1xuICAgIHRoaXMuc2Z4LnN1bW1pdF9jaGVlcj8uc3RvcCgpO1xuICAgIHRoaXMuc2Z4LnN1bW1pdF9mYW5mYXJlPy5zdG9wKCk7XG4gIH1cblxuICAvKipcbiAgICogTGlnaHR3ZWlnaHQgcHJvY2VkdXJhbCBXZWJBdWRpbyBzdGFyLWNoaW1lIGFycGVnZ2lvIGxheWVyZWQgb3ZlciBjb25mZXR0aSBidXJzdHMuXG4gICAqL1xuICBwdWJsaWMgcGxheVN5bnRoU3BhcmtsZUFycGVnZ2lvKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCB8fCB0aGlzLm11dGVkKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gSG93bGVyLmN0eDtcbiAgICBpZiAoIWN0eCB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJykgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICBjb25zdCBub3RlcyA9IFsxMDQ2LjUsIDEzMTguNTEsIDE1NjcuOTgsIDIwOTMuMCwgMjYzNy4wMl07XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IG5vdGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUobm90ZXNbaV0sIG5vdyArIGkgKiAwLjA1NSk7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGkgKiAwLjA1NSk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjA2NSwgbm93ICsgaSAqIDAuMDU1ICsgMC4wMTIpO1xuICAgICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGkgKiAwLjA1NSArIDAuMzQpO1xuICAgICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICAgIG9zYy5zdGFydChub3cgKyBpICogMC4wNTUpO1xuICAgICAgICBvc2Muc3RvcChub3cgKyBpICogMC4wNTUgKyAwLjM2KTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBXZWJBdWRpbyBzY2hlZHVsaW5nIGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubXV0ZWQgPSAhdGhpcy5tdXRlZDtcbiAgICBIb3dsZXIubXV0ZSh0aGlzLm11dGVkKTtcbiAgICBpZiAoIXRoaXMubXV0ZWQgJiYgdGhpcy51bmxvY2tlZCAmJiB0aGlzLmJnbVdhbnRlZCAmJiB0aGlzLmJnbSAmJiAhdGhpcy5iZ20ucGxheWluZygpKSB7XG4gICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLm11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubXV0ZWQ7XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBHTFRGLCBHTFRGTG9hZGVyIH0gZnJvbSAndGhyZWUvYWRkb25zL2xvYWRlcnMvR0xURkxvYWRlci5qcyc7XG5pbXBvcnQgeyBDTElGRl9DT05TVEFOVFMgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IG1lcmdlTWVzaGVzVG9WZXJ0ZXhDb2xvckdlb21ldHJ5IH0gZnJvbSAnLi93b3JsZCc7XG5cbmV4cG9ydCB0eXBlIENsaW1iZXJBbmltTW9kZSA9ICd0aXRsZScgfCAnY2xpbWJpbmcnIHwgJ2hpdCcgfCAnZmFsbGluZycgfCAnc3VtbWl0JztcblxuY29uc3QgTUFYX0NVU1RPTV9URVhUVVJFX0RJTSA9IDEwMjQ7XG5jb25zdCBISUdIX1BPTFlfU0hBRE9XX1RIUkVTSE9MRCA9IDE1MDAwO1xuXG5mdW5jdGlvbiBjcmVhdGVTb2Z0U2hhZG93VGV4dHVyZSgpOiBUSFJFRS5DYW52YXNUZXh0dXJlIHtcbiAgY29uc3Qgc2l6ZSA9IDEyODtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gIGNhbnZhcy53aWR0aCA9IHNpemU7XG4gIGNhbnZhcy5oZWlnaHQgPSBzaXplO1xuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgaWYgKGN0eCkge1xuICAgIGNvbnN0IGhhbGYgPSBzaXplICogMC41O1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoaGFsZiwgaGFsZiwgMCwgaGFsZiwgaGFsZiwgaGFsZik7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC4wLCAncmdiYSgxNSwgMjMsIDQyLCAwLjc0KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNDUsICdyZ2JhKDE1LCAyMywgNDIsIDAuNDIpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC43OCwgJ3JnYmEoMTUsIDIzLCA0MiwgMC4xMiknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLjAsICdyZ2JhKDE1LCAyMywgNDIsIDAuMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgc2l6ZSwgc2l6ZSk7XG4gIH1cbiAgY29uc3QgdGV4ID0gbmV3IFRIUkVFLkNhbnZhc1RleHR1cmUoY2FudmFzKTtcbiAgdGV4LmNvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgdGV4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgcmV0dXJuIHRleDtcbn1cblxuZXhwb3J0IHR5cGUgSG9sZExvb2t1cEZuID0gKHg6IG51bWJlciwgeTogbnVtYmVyLCBtYXhEaXN0OiBudW1iZXIsIG91dDogVEhSRUUuVmVjdG9yMykgPT4gYm9vbGVhbjtcblxuaW50ZXJmYWNlIERlZmF1bHRKb2ludHMge1xuICBwZWx2aXM/OiBUSFJFRS5PYmplY3QzRDtcbiAgdG9yc28/OiBUSFJFRS5PYmplY3QzRDtcbiAgaGVhZD86IFRIUkVFLk9iamVjdDNEO1xuICBwb255dGFpbD86IFRIUkVFLk9iamVjdDNEO1xuICBsZWZ0VXBwZXJBcm0/OiBUSFJFRS5PYmplY3QzRDtcbiAgbGVmdEZvcmVhcm0/OiBUSFJFRS5PYmplY3QzRDtcbiAgbGVmdEhhbmQ/OiBUSFJFRS5PYmplY3QzRDtcbiAgcmlnaHRVcHBlckFybT86IFRIUkVFLk9iamVjdDNEO1xuICByaWdodEZvcmVhcm0/OiBUSFJFRS5PYmplY3QzRDtcbiAgcmlnaHRIYW5kPzogVEhSRUUuT2JqZWN0M0Q7XG4gIGxlZnRUaGlnaD86IFRIUkVFLk9iamVjdDNEO1xuICBsZWZ0U2hpbj86IFRIUkVFLk9iamVjdDNEO1xuICByaWdodFRoaWdoPzogVEhSRUUuT2JqZWN0M0Q7XG4gIHJpZ2h0U2hpbj86IFRIUkVFLk9iamVjdDNEO1xufVxuXG50eXBlIFZybUJvbmVLZXkgPVxuICB8ICdoaXBzJ1xuICB8ICdzcGluZSdcbiAgfCAnY2hlc3QnXG4gIHwgJ25lY2snXG4gIHwgJ2hlYWQnXG4gIHwgJ2xlZnRVcHBlckFybSdcbiAgfCAnbGVmdExvd2VyQXJtJ1xuICB8ICdsZWZ0SGFuZCdcbiAgfCAncmlnaHRVcHBlckFybSdcbiAgfCAncmlnaHRMb3dlckFybSdcbiAgfCAncmlnaHRIYW5kJ1xuICB8ICdsZWZ0VXBwZXJMZWcnXG4gIHwgJ2xlZnRMb3dlckxlZydcbiAgfCAncmlnaHRVcHBlckxlZydcbiAgfCAncmlnaHRMb3dlckxlZyc7XG5cbnR5cGUgRmluZ2VyQm9uZUtleSA9XG4gIHwgJ2xlZnRUaHVtYlByb3hpbWFsJ1xuICB8ICdsZWZ0VGh1bWJJbnRlcm1lZGlhdGUnXG4gIHwgJ2xlZnRUaHVtYkRpc3RhbCdcbiAgfCAnbGVmdEluZGV4UHJveGltYWwnXG4gIHwgJ2xlZnRJbmRleEludGVybWVkaWF0ZSdcbiAgfCAnbGVmdEluZGV4RGlzdGFsJ1xuICB8ICdsZWZ0TWlkZGxlUHJveGltYWwnXG4gIHwgJ2xlZnRNaWRkbGVJbnRlcm1lZGlhdGUnXG4gIHwgJ2xlZnRNaWRkbGVEaXN0YWwnXG4gIHwgJ2xlZnRSaW5nUHJveGltYWwnXG4gIHwgJ2xlZnRSaW5nSW50ZXJtZWRpYXRlJ1xuICB8ICdsZWZ0UmluZ0Rpc3RhbCdcbiAgfCAnbGVmdExpdHRsZVByb3hpbWFsJ1xuICB8ICdsZWZ0TGl0dGxlSW50ZXJtZWRpYXRlJ1xuICB8ICdsZWZ0TGl0dGxlRGlzdGFsJ1xuICB8ICdyaWdodFRodW1iUHJveGltYWwnXG4gIHwgJ3JpZ2h0VGh1bWJJbnRlcm1lZGlhdGUnXG4gIHwgJ3JpZ2h0VGh1bWJEaXN0YWwnXG4gIHwgJ3JpZ2h0SW5kZXhQcm94aW1hbCdcbiAgfCAncmlnaHRJbmRleEludGVybWVkaWF0ZSdcbiAgfCAncmlnaHRJbmRleERpc3RhbCdcbiAgfCAncmlnaHRNaWRkbGVQcm94aW1hbCdcbiAgfCAncmlnaHRNaWRkbGVJbnRlcm1lZGlhdGUnXG4gIHwgJ3JpZ2h0TWlkZGxlRGlzdGFsJ1xuICB8ICdyaWdodFJpbmdQcm94aW1hbCdcbiAgfCAncmlnaHRSaW5nSW50ZXJtZWRpYXRlJ1xuICB8ICdyaWdodFJpbmdEaXN0YWwnXG4gIHwgJ3JpZ2h0TGl0dGxlUHJveGltYWwnXG4gIHwgJ3JpZ2h0TGl0dGxlSW50ZXJtZWRpYXRlJ1xuICB8ICdyaWdodExpdHRsZURpc3RhbCc7XG5cbmludGVyZmFjZSBNYXBwZWRCb25lIHtcbiAgbm9kZTogVEhSRUUuT2JqZWN0M0Q7XG4gIHJlc3RRdWF0OiBUSFJFRS5RdWF0ZXJuaW9uO1xuICByZXN0UG9zWTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgTWFwcGVkRmluZ2VyQm9uZSB7XG4gIGtleTogRmluZ2VyQm9uZUtleTtcbiAgbm9kZTogVEhSRUUuT2JqZWN0M0Q7XG4gIHJlc3RRdWF0OiBUSFJFRS5RdWF0ZXJuaW9uO1xuICBzaWRlOiAnbGVmdCcgfCAncmlnaHQnO1xuICBpc1RodW1iOiBib29sZWFuO1xuICBzZWdtZW50OiAwIHwgMSB8IDI7XG4gIGxvY2FsQ3VybEF4aXM6IFRIUkVFLlZlY3RvcjM7XG59XG5cbmludGVyZmFjZSBIYW5kTG9jYWxCYXNpcyB7XG4gIGZpbmdlckRpcjogVEhSRUUuVmVjdG9yMztcbiAgcGFsbURpcjogVEhSRUUuVmVjdG9yMztcbiAgc2lkZURpcjogVEhSRUUuVmVjdG9yMztcbn1cblxuaW50ZXJmYWNlIEZsYXNoRW50cnkge1xuICBtYXQ6IFRIUkVFLk1hdGVyaWFsICYgeyBjb2xvcj86IFRIUkVFLkNvbG9yIH07XG4gIG9yaWdDb2xvcjogVEhSRUUuQ29sb3I7XG59XG5cbmNvbnN0IFRBUkdFVF9BVkFUQVJfSEVJR0hUID0gMS42MjtcbmNvbnN0IERFRkFVTFRfQVZBVEFSX05BTUUgPSAnXHUzMEM3XHUzMEQ1XHUzMEE5XHUzMEVCXHUzMEM4JztcblxuY29uc3QgRklOR0VSX0JPTkVfS0VZUzogRmluZ2VyQm9uZUtleVtdID0gW1xuICAnbGVmdFRodW1iUHJveGltYWwnLCAnbGVmdFRodW1iSW50ZXJtZWRpYXRlJywgJ2xlZnRUaHVtYkRpc3RhbCcsXG4gICdsZWZ0SW5kZXhQcm94aW1hbCcsICdsZWZ0SW5kZXhJbnRlcm1lZGlhdGUnLCAnbGVmdEluZGV4RGlzdGFsJyxcbiAgJ2xlZnRNaWRkbGVQcm94aW1hbCcsICdsZWZ0TWlkZGxlSW50ZXJtZWRpYXRlJywgJ2xlZnRNaWRkbGVEaXN0YWwnLFxuICAnbGVmdFJpbmdQcm94aW1hbCcsICdsZWZ0UmluZ0ludGVybWVkaWF0ZScsICdsZWZ0UmluZ0Rpc3RhbCcsXG4gICdsZWZ0TGl0dGxlUHJveGltYWwnLCAnbGVmdExpdHRsZUludGVybWVkaWF0ZScsICdsZWZ0TGl0dGxlRGlzdGFsJyxcbiAgJ3JpZ2h0VGh1bWJQcm94aW1hbCcsICdyaWdodFRodW1iSW50ZXJtZWRpYXRlJywgJ3JpZ2h0VGh1bWJEaXN0YWwnLFxuICAncmlnaHRJbmRleFByb3hpbWFsJywgJ3JpZ2h0SW5kZXhJbnRlcm1lZGlhdGUnLCAncmlnaHRJbmRleERpc3RhbCcsXG4gICdyaWdodE1pZGRsZVByb3hpbWFsJywgJ3JpZ2h0TWlkZGxlSW50ZXJtZWRpYXRlJywgJ3JpZ2h0TWlkZGxlRGlzdGFsJyxcbiAgJ3JpZ2h0UmluZ1Byb3hpbWFsJywgJ3JpZ2h0UmluZ0ludGVybWVkaWF0ZScsICdyaWdodFJpbmdEaXN0YWwnLFxuICAncmlnaHRMaXR0bGVQcm94aW1hbCcsICdyaWdodExpdHRsZUludGVybWVkaWF0ZScsICdyaWdodExpdHRsZURpc3RhbCcsXG5dO1xuXG5jb25zdCBGSU5HRVJfS0VZX1NFVCA9IG5ldyBTZXQ8c3RyaW5nPihGSU5HRVJfQk9ORV9LRVlTKTtcblxuLy8gVlJNIDEuMCByZW5hbWVzIHRodW1iIHByb3hpbWFsL2ludGVybWVkaWF0ZSB0byBtZXRhY2FycGFsL3Byb3hpbWFsXG5jb25zdCBWUk0xX0ZJTkdFUl9BTElBUzogUmVjb3JkPHN0cmluZywgRmluZ2VyQm9uZUtleT4gPSB7XG4gIGxlZnRUaHVtYk1ldGFjYXJwYWw6ICdsZWZ0VGh1bWJQcm94aW1hbCcsXG4gIHJpZ2h0VGh1bWJNZXRhY2FycGFsOiAncmlnaHRUaHVtYlByb3hpbWFsJyxcbn07XG5cbmNvbnN0IEZBTExCQUNLX0JPTkVfUEFUVEVSTlM6IFJlY29yZDxWcm1Cb25lS2V5LCBSZWdFeHBbXT4gPSB7XG4gIGhpcHM6IFsvXmhpcHMkL2ksIC9qX2JpcF9jX2hpcHMvaSwgL3BlbHZpcy9pLCAvbWl4YW1vcmlnLipoaXBzL2ldLFxuICBzcGluZTogWy9ec3BpbmUkL2ksIC9qX2JpcF9jX3NwaW5lL2ksIC9taXhhbW9yaWcuKnNwaW5lL2ldLFxuICBjaGVzdDogWy9eY2hlc3QkL2ksIC91cHBlcmNoZXN0L2ksIC9qX2JpcF9jX2NoZXN0L2ksIC9qX2JpcF9jX3VwcGVyY2hlc3QvaSwgL21peGFtb3JpZy4qc3BpbmUyL2ldLFxuICBuZWNrOiBbL15uZWNrJC9pLCAval9iaXBfY19uZWNrL2ksIC9taXhhbW9yaWcuKm5lY2svaV0sXG4gIGhlYWQ6IFsvXmhlYWQkL2ksIC9qX2JpcF9jX2hlYWQvaSwgL21peGFtb3JpZy4qaGVhZC9pXSxcbiAgbGVmdFVwcGVyQXJtOiBbL2xlZnR1cHBlcmFybS9pLCAval9iaXBfbF91cHBlcmFybS9pLCAvbGVmdC4qYXJtJC9pLCAvdXBwZXJhcm0uKmwkL2ksIC9taXhhbW9yaWcuKmxlZnRhcm0vaV0sXG4gIGxlZnRMb3dlckFybTogWy9sZWZ0bG93ZXJhcm0vaSwgL2pfYmlwX2xfbG93ZXJhcm0vaSwgL2xlZnQuKmZvcmVhcm0vaSwgL2xvd2VyYXJtLipsJC9pLCAvbWl4YW1vcmlnLipsZWZ0Zm9yZWFybS9pXSxcbiAgbGVmdEhhbmQ6IFsvXmxlZnRoYW5kJC9pLCAval9iaXBfbF9oYW5kL2ksIC9oYW5kLipsJC9pLCAvbWl4YW1vcmlnLipsZWZ0aGFuZCQvaV0sXG4gIHJpZ2h0VXBwZXJBcm06IFsvcmlnaHR1cHBlcmFybS9pLCAval9iaXBfcl91cHBlcmFybS9pLCAvcmlnaHQuKmFybSQvaSwgL3VwcGVyYXJtLipyJC9pLCAvbWl4YW1vcmlnLipyaWdodGFybS9pXSxcbiAgcmlnaHRMb3dlckFybTogWy9yaWdodGxvd2VyYXJtL2ksIC9qX2JpcF9yX2xvd2VyYXJtL2ksIC9yaWdodC4qZm9yZWFybS9pLCAvbG93ZXJhcm0uKnIkL2ksIC9taXhhbW9yaWcuKnJpZ2h0Zm9yZWFybS9pXSxcbiAgcmlnaHRIYW5kOiBbL15yaWdodGhhbmQkL2ksIC9qX2JpcF9yX2hhbmQvaSwgL2hhbmQuKnIkL2ksIC9taXhhbW9yaWcuKnJpZ2h0aGFuZCQvaV0sXG4gIGxlZnRVcHBlckxlZzogWy9sZWZ0dXBwZXJsZWcvaSwgL2pfYmlwX2xfdXBwZXJsZWcvaSwgL2xlZnQuKnRoaWdoL2ksIC91cHBlcmxlZy4qbCQvaSwgL21peGFtb3JpZy4qbGVmdHVwbGVnL2ldLFxuICBsZWZ0TG93ZXJMZWc6IFsvbGVmdGxvd2VybGVnL2ksIC9qX2JpcF9sX2xvd2VybGVnL2ksIC9sZWZ0LipzaGluL2ksIC9sZWZ0LipsZWckL2ksIC9sb3dlcmxlZy4qbCQvaSwgL21peGFtb3JpZy4qbGVmdGxlZy9pXSxcbiAgcmlnaHRVcHBlckxlZzogWy9yaWdodHVwcGVybGVnL2ksIC9qX2JpcF9yX3VwcGVybGVnL2ksIC9yaWdodC4qdGhpZ2gvaSwgL3VwcGVybGVnLipyJC9pLCAvbWl4YW1vcmlnLipyaWdodHVwbGVnL2ldLFxuICByaWdodExvd2VyTGVnOiBbL3JpZ2h0bG93ZXJsZWcvaSwgL2pfYmlwX3JfbG93ZXJsZWcvaSwgL3JpZ2h0LipzaGluL2ksIC9yaWdodC4qbGVnJC9pLCAvbG93ZXJsZWcuKnIkL2ksIC9taXhhbW9yaWcuKnJpZ2h0bGVnL2ldLFxufTtcblxuaW50ZXJmYWNlIFB1ZmZQYXJ0aWNsZSB7XG4gIGFjdGl2ZTogYm9vbGVhbjtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHo6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgdno6IG51bWJlcjtcbiAgYWdlOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5jbGFzcyBDbGltYkNvbnRhY3RQdWZmcyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWVzaDogVEhSRUUuSW5zdGFuY2VkTWVzaDtcbiAgcHJpdmF0ZSByZWFkb25seSBwYXJ0aWNsZXM6IFB1ZmZQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcmVhZG9ubHkgZHVtbXkgPSBuZXcgVEhSRUUuT2JqZWN0M0QoKTtcbiAgcHJpdmF0ZSBjdXJzb3IgPSAwO1xuICBwcml2YXRlIGFjdGl2ZUNvdW50ID0gMDtcblxuICBjb25zdHJ1Y3RvcihtYXhDb3VudCA9IDI0KSB7XG4gICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLkljb3NhaGVkcm9uR2VvbWV0cnkoMC4wNDgsIDApO1xuICAgIGNvbnN0IG1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmOGZhZmMsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuNzIsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLm1lc2ggPSBuZXcgVEhSRUUuSW5zdGFuY2VkTWVzaChnZW8sIG1hdCwgbWF4Q291bnQpO1xuICAgIHRoaXMubWVzaC5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5tZXNoLnZpc2libGUgPSBmYWxzZTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbWF4Q291bnQ7IGkrKykge1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgICAgIHg6IDAsXG4gICAgICAgIHk6IC0xMDAsXG4gICAgICAgIHo6IDAsXG4gICAgICAgIHZ4OiAwLFxuICAgICAgICB2eTogMCxcbiAgICAgICAgdno6IDAsXG4gICAgICAgIGFnZTogMCxcbiAgICAgICAgbGlmZTogMC4zLFxuICAgICAgICBzaXplOiAxLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmR1bW15LnNjYWxlLnNldCgwLCAwLCAwKTtcbiAgICAgIHRoaXMuZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICB0aGlzLm1lc2guc2V0TWF0cml4QXQoaSwgdGhpcy5kdW1teS5tYXRyaXgpO1xuICAgIH1cbiAgICB0aGlzLm1lc2guaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICB9XG5cbiAgcHVibGljIGFkZFRvU2NlbmUoc2NlbmU6IFRIUkVFLlNjZW5lKTogdm9pZCB7XG4gICAgc2NlbmUuYWRkKHRoaXMubWVzaCk7XG4gIH1cblxuICBwdWJsaWMgc3Bhd24oeDogbnVtYmVyLCB5OiBudW1iZXIsIHo6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNvdW50ID0gNDtcbiAgICBmb3IgKGxldCBrID0gMDsgayA8IGNvdW50OyBrKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1t0aGlzLmN1cnNvcl07XG4gICAgICB0aGlzLmN1cnNvciA9ICh0aGlzLmN1cnNvciArIDEpICUgdGhpcy5wYXJ0aWNsZXMubGVuZ3RoO1xuICAgICAgaWYgKCFwLmFjdGl2ZSkgdGhpcy5hY3RpdmVDb3VudCsrO1xuICAgICAgY29uc3QgYW5nbGUgPSAoayAvIGNvdW50KSAqIE1hdGguUEkgKiAyICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC43O1xuICAgICAgY29uc3Qgc3BlZWQgPSAwLjI4ICsgTWF0aC5yYW5kb20oKSAqIDAuMjY7XG4gICAgICBwLmFjdGl2ZSA9IHRydWU7XG4gICAgICBwLnggPSB4ICsgTWF0aC5jb3MoYW5nbGUpICogMC4wMztcbiAgICAgIHAueSA9IHkgKyBNYXRoLnNpbihhbmdsZSkgKiAwLjAzO1xuICAgICAgcC56ID0geiArIDAuMDI7XG4gICAgICBwLnZ4ID0gTWF0aC5jb3MoYW5nbGUpICogc3BlZWQ7XG4gICAgICBwLnZ5ID0gTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgKiAwLjc1ICsgMC4xMjtcbiAgICAgIHAudnogPSAwLjIyICsgTWF0aC5yYW5kb20oKSAqIDAuMTY7XG4gICAgICBwLmFnZSA9IDA7XG4gICAgICBwLmxpZmUgPSAwLjI0ICsgTWF0aC5yYW5kb20oKSAqIDAuMTQ7XG4gICAgICBwLnNpemUgPSAwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTU7XG4gICAgfVxuICAgIHRoaXMubWVzaC52aXNpYmxlID0gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVDb3VudCA9PT0gMCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlQ291bnQgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5wYXJ0aWNsZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRoaXMucGFydGljbGVzW2ldLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5kdW1teS5zY2FsZS5zZXQoMCwgMCwgMCk7XG4gICAgICB0aGlzLmR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgICAgdGhpcy5tZXNoLnNldE1hdHJpeEF0KGksIHRoaXMuZHVtbXkubWF0cml4KTtcbiAgICB9XG4gICAgdGhpcy5tZXNoLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICB0aGlzLm1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYWN0aXZlQ291bnQgPT09IDApIHJldHVybjtcbiAgICBsZXQgcmVtYWluaW5nID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucGFydGljbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBpZiAoIXAuYWN0aXZlKSBjb250aW51ZTtcbiAgICAgIHAuYWdlICs9IGR0O1xuICAgICAgaWYgKHAuYWdlID49IHAubGlmZSkge1xuICAgICAgICBwLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICB0aGlzLmR1bW15LnNjYWxlLnNldCgwLCAwLCAwKTtcbiAgICAgICAgdGhpcy5kdW1teS51cGRhdGVNYXRyaXgoKTtcbiAgICAgICAgdGhpcy5tZXNoLnNldE1hdHJpeEF0KGksIHRoaXMuZHVtbXkubWF0cml4KTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICByZW1haW5pbmcrKztcbiAgICAgIGNvbnN0IHQgPSBwLmFnZSAvIHAubGlmZTtcbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC56ICs9IHAudnogKiBkdDtcbiAgICAgIHAudnggKj0gMC45MjtcbiAgICAgIHAudnkgKj0gMC45MjtcbiAgICAgIHAudnogKj0gMC45MjtcbiAgICAgIGNvbnN0IHMgPSBwLnNpemUgKiAoMC40NSArIHQgKiAwLjg1KSAqICgxIC0gdCk7XG4gICAgICB0aGlzLmR1bW15LnBvc2l0aW9uLnNldChwLngsIHAueSwgcC56KTtcbiAgICAgIHRoaXMuZHVtbXkucm90YXRpb24uc2V0KHQgKiAyLjUsIHQgKiAxLjgsIDApO1xuICAgICAgdGhpcy5kdW1teS5zY2FsZS5zZXRTY2FsYXIoTWF0aC5tYXgoMC4wMDEsIHMpKTtcbiAgICAgIHRoaXMuZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICB0aGlzLm1lc2guc2V0TWF0cml4QXQoaSwgdGhpcy5kdW1teS5tYXRyaXgpO1xuICAgIH1cbiAgICB0aGlzLmFjdGl2ZUNvdW50ID0gcmVtYWluaW5nO1xuICAgIHRoaXMubWVzaC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgdGhpcy5tZXNoLnZpc2libGUgPSByZW1haW5pbmcgPiAwO1xuICB9XG59XG5cbmZ1bmN0aW9uIGRpc3Bvc2VUZXh0dXJlUmVzb3VyY2UoXG4gIHRleDogVEhSRUUuVGV4dHVyZSxcbiAgZGlzcG9zZWRUZXg6IFNldDxUSFJFRS5UZXh0dXJlPixcbik6IHZvaWQge1xuICBpZiAoZGlzcG9zZWRUZXguaGFzKHRleCkgfHwgdGV4LnVzZXJEYXRhPy5zaGFyZWRUb29uKSByZXR1cm47XG4gIGRpc3Bvc2VkVGV4LmFkZCh0ZXgpO1xuICBjb25zdCBpbWcgPSB0ZXguaW1hZ2UgYXMgKHsgY2xvc2U/OiAoKSA9PiB2b2lkOyB3aWR0aD86IG51bWJlcjsgaGVpZ2h0PzogbnVtYmVyIH0gfCBIVE1MQ2FudmFzRWxlbWVudCkgfCB1bmRlZmluZWQ7XG4gIGlmIChpbWcpIHtcbiAgICBpZiAodHlwZW9mIChpbWcgYXMgSW1hZ2VCaXRtYXApLmNsb3NlID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICB0cnkge1xuICAgICAgICAoaW1nIGFzIEltYWdlQml0bWFwKS5jbG9zZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSBhbHJlYWR5LWNsb3NlZCBJbWFnZUJpdG1hcFxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodHlwZW9mIEhUTUxDYW52YXNFbGVtZW50ICE9PSAndW5kZWZpbmVkJyAmJiBpbWcgaW5zdGFuY2VvZiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgICAgaW1nLndpZHRoID0gMDtcbiAgICAgIGltZy5oZWlnaHQgPSAwO1xuICAgIH1cbiAgfVxuICB0ZXguZGlzcG9zZSgpO1xufVxuXG5mdW5jdGlvbiBkaXNwb3NlT2JqZWN0VHJlZShyb290OiBUSFJFRS5PYmplY3QzRCk6IHZvaWQge1xuICBjb25zdCBkaXNwb3NlZFRleCA9IG5ldyBTZXQ8VEhSRUUuVGV4dHVyZT4oKTtcbiAgY29uc3QgZGlzcG9zZWRHZW8gPSBuZXcgU2V0PFRIUkVFLkJ1ZmZlckdlb21ldHJ5PigpO1xuICBjb25zdCBkaXNwb3NlZE1hdCA9IG5ldyBTZXQ8VEhSRUUuTWF0ZXJpYWw+KCk7XG4gIHJvb3QudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgIGNvbnN0IHNraW5uZWQgPSBvYmogYXMgVEhSRUUuU2tpbm5lZE1lc2g7XG4gICAgaWYgKHNraW5uZWQuaXNTa2lubmVkTWVzaCAmJiBza2lubmVkLnNrZWxldG9uKSB7XG4gICAgICBza2lubmVkLnNrZWxldG9uLmRpc3Bvc2UoKTtcbiAgICB9XG4gICAgY29uc3QgbWVzaCA9IG9iaiBhcyBUSFJFRS5NZXNoO1xuICAgIGlmIChtZXNoLmlzTWVzaCkge1xuICAgICAgaWYgKG1lc2guZ2VvbWV0cnkgJiYgIWRpc3Bvc2VkR2VvLmhhcyhtZXNoLmdlb21ldHJ5KSkge1xuICAgICAgICBkaXNwb3NlZEdlby5hZGQobWVzaC5nZW9tZXRyeSk7XG4gICAgICAgIG1lc2guZ2VvbWV0cnkuZGlzcG9zZSgpO1xuICAgICAgfVxuICAgICAgY29uc3QgbWF0cyA9IEFycmF5LmlzQXJyYXkobWVzaC5tYXRlcmlhbCkgPyBtZXNoLm1hdGVyaWFsIDogW21lc2gubWF0ZXJpYWxdO1xuICAgICAgZm9yIChjb25zdCBtIG9mIG1hdHMpIHtcbiAgICAgICAgaWYgKCFtIHx8IGRpc3Bvc2VkTWF0LmhhcyhtKSkgY29udGludWU7XG4gICAgICAgIGRpc3Bvc2VkTWF0LmFkZChtKTtcbiAgICAgICAgY29uc3QgYW55TWF0ID0gbSBhcyB1bmtub3duIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICAgICAgICBmb3IgKGNvbnN0IGtleSBvZiBPYmplY3Qua2V5cyhhbnlNYXQpKSB7XG4gICAgICAgICAgY29uc3QgdmFsID0gYW55TWF0W2tleV07XG4gICAgICAgICAgaWYgKHZhbCAmJiB0eXBlb2YgdmFsID09PSAnb2JqZWN0JyAmJiAodmFsIGFzIFRIUkVFLlRleHR1cmUpLmlzVGV4dHVyZSkge1xuICAgICAgICAgICAgZGlzcG9zZVRleHR1cmVSZXNvdXJjZSh2YWwgYXMgVEhSRUUuVGV4dHVyZSwgZGlzcG9zZWRUZXgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBtLmRpc3Bvc2UoKTtcbiAgICAgIH1cbiAgICB9XG4gIH0pO1xuICByb290LmNsZWFyKCk7XG59XG5cbmZ1bmN0aW9uIG9wdGltaXplQ3VzdG9tVGV4dHVyZXMocm9vdDogVEhSRUUuT2JqZWN0M0QpOiB2b2lkIHtcbiAgY29uc3Qgc2VlbiA9IG5ldyBTZXQ8VEhSRUUuVGV4dHVyZT4oKTtcbiAgcm9vdC50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgY29uc3QgbWVzaCA9IG9iaiBhcyBUSFJFRS5NZXNoO1xuICAgIGlmICghbWVzaC5pc01lc2gpIHJldHVybjtcbiAgICBjb25zdCBtYXRzID0gQXJyYXkuaXNBcnJheShtZXNoLm1hdGVyaWFsKSA/IG1lc2gubWF0ZXJpYWwgOiBbbWVzaC5tYXRlcmlhbF07XG4gICAgZm9yIChjb25zdCBtIG9mIG1hdHMpIHtcbiAgICAgIGlmICghbSkgY29udGludWU7XG4gICAgICBjb25zdCBhbnlNYXQgPSBtIGFzIHVua25vd24gYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG4gICAgICBmb3IgKGNvbnN0IGtleSBvZiBbJ21hcCcsICdub3JtYWxNYXAnLCAncm91Z2huZXNzTWFwJywgJ21ldGFsbmVzc01hcCcsICdlbWlzc2l2ZU1hcCcsICdhbHBoYU1hcCddKSB7XG4gICAgICAgIGNvbnN0IHRleCA9IGFueU1hdFtrZXldIGFzIFRIUkVFLlRleHR1cmUgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICghdGV4IHx8IHNlZW4uaGFzKHRleCkgfHwgdGV4LnVzZXJEYXRhPy5zaGFyZWRUb29uKSBjb250aW51ZTtcbiAgICAgICAgc2Vlbi5hZGQodGV4KTtcblxuICAgICAgICB0ZXgubWluRmlsdGVyID0gVEhSRUUuTGluZWFyTWlwbWFwTmVhcmVzdEZpbHRlcjtcbiAgICAgICAgY29uc3QgaW1nID0gdGV4LmltYWdlIGFzIChJbWFnZUJpdG1hcCB8IEhUTUxJbWFnZUVsZW1lbnQgfCBIVE1MQ2FudmFzRWxlbWVudCkgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICghaW1nIHx8IHR5cGVvZiBkb2N1bWVudCA9PT0gJ3VuZGVmaW5lZCcpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCB3ID0gKGltZyBhcyBJbWFnZUJpdG1hcCkud2lkdGggfHwgKGltZyBhcyBIVE1MSW1hZ2VFbGVtZW50KS5uYXR1cmFsV2lkdGggfHwgMDtcbiAgICAgICAgY29uc3QgaCA9IChpbWcgYXMgSW1hZ2VCaXRtYXApLmhlaWdodCB8fCAoaW1nIGFzIEhUTUxJbWFnZUVsZW1lbnQpLm5hdHVyYWxIZWlnaHQgfHwgMDtcbiAgICAgICAgaWYgKHcgPiBNQVhfQ1VTVE9NX1RFWFRVUkVfRElNIHx8IGggPiBNQVhfQ1VTVE9NX1RFWFRVUkVfRElNKSB7XG4gICAgICAgICAgY29uc3Qgc2NhbGUgPSBNQVhfQ1VTVE9NX1RFWFRVUkVfRElNIC8gTWF0aC5tYXgodywgaCk7XG4gICAgICAgICAgY29uc3QgbncgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHcgKiBzY2FsZSkpO1xuICAgICAgICAgIGNvbnN0IG5oID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChoICogc2NhbGUpKTtcbiAgICAgICAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICAgICAgICBjYW52YXMud2lkdGggPSBudztcbiAgICAgICAgICBjYW52YXMuaGVpZ2h0ID0gbmg7XG4gICAgICAgICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgY3R4LmRyYXdJbWFnZShpbWcgYXMgQ2FudmFzSW1hZ2VTb3VyY2UsIDAsIDAsIG53LCBuaCk7XG4gICAgICAgICAgICBpZiAodHlwZW9mIChpbWcgYXMgSW1hZ2VCaXRtYXApLmNsb3NlID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgKGltZyBhcyBJbWFnZUJpdG1hcCkuY2xvc2UoKTtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgLy8gSWdub3JlXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRleC5pbWFnZSA9IGNhbnZhcztcbiAgICAgICAgICAgIHRleC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9KTtcbn1cblxuZXhwb3J0IGNsYXNzIENsaW1iZXJSaWcge1xuICBwdWJsaWMgcmVhZG9ubHkgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHVibGljIGF2YXRhck5hbWUgPSBERUZBVUxUX0FWQVRBUl9OQU1FO1xuICBwdWJsaWMgaXNDdXN0b21BdmF0YXIgPSBmYWxzZTtcblxuICBwcml2YXRlIHJlYWRvbmx5IGJvZHlQaXZvdCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IGNvbnRhY3RQdWZmcyA9IG5ldyBDbGltYkNvbnRhY3RQdWZmcygyNCk7XG4gIHByaXZhdGUgaG9sZExvb2t1cDogSG9sZExvb2t1cEZuIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlUm9vdDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkZWZhdWx0Um9vdDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjdXN0b21Sb290OiBUSFJFRS5PYmplY3QzRCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJsb2JTaGFkb3c6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgYmxvYlNoYWRvd01hdDogVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gIHByaXZhdGUgdXNlQmxvYlNoYWRvdyA9IGZhbHNlO1xuICBwcml2YXRlIGlzQmxpbmtWaXNpYmxlID0gdHJ1ZTtcbiAgcHJpdmF0ZSBsYXN0QW5pbU1vZGU6IENsaW1iZXJBbmltTW9kZSA9ICd0aXRsZSc7XG5cbiAgcHJpdmF0ZSBkZWZhdWx0Sm9pbnRzOiBEZWZhdWx0Sm9pbnRzID0ge307XG4gIHByaXZhdGUgcmVhZG9ubHkgaWRlbnRpdHlRdWF0ID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKTtcbiAgcHJpdmF0ZSB2cm1Cb25lczogUGFydGlhbDxSZWNvcmQ8VnJtQm9uZUtleSwgTWFwcGVkQm9uZT4+ID0ge307XG4gIHByaXZhdGUgdnJtRmluZ2VyczogTWFwcGVkRmluZ2VyQm9uZVtdID0gW107XG4gIHByaXZhdGUgdnJtSGFuZEJhc2lzOiB7IGxlZnQ6IEhhbmRMb2NhbEJhc2lzIHwgbnVsbDsgcmlnaHQ6IEhhbmRMb2NhbEJhc2lzIHwgbnVsbCB9ID0ge1xuICAgIGxlZnQ6IG51bGwsXG4gICAgcmlnaHQ6IG51bGwsXG4gIH07XG4gIHByaXZhdGUgaGFzVnJtQm9uZXMgPSBmYWxzZTtcbiAgcHJpdmF0ZSB2cm1JczEwID0gZmFsc2U7IC8vIFZSTSAwLjAgZmFjZXMgLVogaW4gZ2xURiBzcGFjZSAodnJtSXMxMD1mYWxzZSksIFZSTSAxLjAgLyBnbFRGIDIuMCBmYWNlICtaICh2cm1JczEwPXRydWUpXG5cbiAgcHJpdmF0ZSBkZWZhdWx0Rmxhc2hFbnRyaWVzOiBGbGFzaEVudHJ5W10gPSBbXTtcbiAgcHJpdmF0ZSBhY3RpdmVGbGFzaEVudHJpZXM6IEZsYXNoRW50cnlbXSA9IFtdO1xuICBwcml2YXRlIGxhc3RGbGFzaEFtb3VudCA9IDA7XG5cbiAgcHJpdmF0ZSBjbGltYlBoYXNlID0gMDtcbiAgcHJpdmF0ZSBzdW1taXRUaW1lID0gMDtcbiAgcHJpdmF0ZSBvdmVyaGVhZExvb2tCbGVuZCA9IDA7XG4gIHByaXZhdGUgcmVhY2hBY3Rpdml0eUJsZW5kID0gMDtcbiAgcHJpdmF0ZSBwcmV2TGVmdFBsYW50ZWQgPSB0cnVlO1xuICBwcml2YXRlIHByZXZSaWdodFBsYW50ZWQgPSB0cnVlO1xuICBwcml2YXRlIGxlZnRIYW5kV29ybGQgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJpZ2h0SGFuZFdvcmxkID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcblxuICAvLyBQcmUtYWxsb2NhdGVkIG1hdGggdGVtcG9yYXJpZXMgKHplcm8gcGVyLWZyYW1lIGFsbG9jYXRpb25zKVxuICBwcml2YXRlIHJlYWRvbmx5IF9oaXRDb2xvciA9IG5ldyBUSFJFRS5Db2xvcigweGZmNGQ2ZCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX3RtcEV1bGVyID0gbmV3IFRIUkVFLkV1bGVyKDAsIDAsIDAsICdYWVonKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfdG1wUXVhdCA9IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX3RtcEJveCA9IG5ldyBUSFJFRS5Cb3gzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX3RtcFNpemUgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IF90bXBDZW50ZXIgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICAvLyBJSyAmIGhhbmQgb3JpZW50YXRpb24gc2NyYXRjaCBtYXRoXG4gIHByaXZhdGUgcmVhZG9ubHkgX2lrUyA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2lrRSA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2lrSCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2lrVVJlc3QgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9pa1ZSZXN0ID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtUb1RhcmdldCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2lrRGlyID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtCZW5kID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtVRGVzID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtFVGFyZ2V0ID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtIVGFyZ2V0ID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtWRGVzID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtWQ3VyciA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2lrRUN1cnIgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9pa0hDdXJyID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtRUGFyZW50ID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtRUGFyZW50SW52ID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtRVXBwZXJSZXN0ID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtRVXBwZXJUYXJnZXQgPSBuZXcgVEhSRUUuUXVhdGVybmlvbigpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9pa1FVcHBlclRhcmdldEludiA9IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2lrUUxvd2VyQ3VyciA9IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2lrUUxvd2VyVGFyZ2V0ID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtRU3dpbmcgPSBuZXcgVEhSRUUuUXVhdGVybmlvbigpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9pa1RhcmdldEwgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9pa1RhcmdldFIgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9pa1BvbGVMID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtQb2xlUiA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2lrSG9sZFBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2lrU2hvdWxkZXJMID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaWtTaG91bGRlclIgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9oYW5kRldvcmxkID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaGFuZFBXb3JsZCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2hhbmRTV29ybGQgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9oYW5kTWF0VyA9IG5ldyBUSFJFRS5NYXRyaXg0KCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2hhbmRNYXRMID0gbmV3IFRIUkVFLk1hdHJpeDQoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfaGFuZE1hdFIgPSBuZXcgVEhSRUUuTWF0cml4NCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9oYW5kUVRhcmdldCA9IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2hhbmRRUGFyZW50SW52ID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKTtcbiAgcHJpdmF0ZSByZWFkb25seSBfZmluZ2VyUSA9IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX3N1bW1pdFN0YXRlID0ge1xuICAgIGp1bXBIZWlnaHQ6IDAsXG4gICAgYWlyRmFjdG9yOiAwLFxuICAgIGNyb3VjaEZhY3RvcjogMCxcbiAgICBzcXVhc2hYOiAxLFxuICAgIHNxdWFzaFk6IDEsXG4gICAgc3Bpblk6IDAsXG4gIH07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5ib2R5UGl2b3QpO1xuXG4gICAgLy8gTGlnaHR3ZWlnaHQgc29mdCByYWRpYWwtZ3JhZGllbnQgZHJvcCBzaGFkb3cgdXNlZCBmb3IgdWx0cmEtaGlnaC1wb2x5IGN1c3RvbSBhdmF0YXJzXG4gICAgLy8gdG8gc2tpcCB0aGUgMm5kIEdQVSBza2lubmluZyBwYXNzLiBLZXB0IGFzIGEgZGlyZWN0IGNoaWxkIG9mIGB0aGlzLmdyb3VwYCAodW5yb3RhdGVkKVxuICAgIC8vIHNvIGl0IGFsd2F5cyBsaWVzIGZsYXQgb24gdGhlIGdyb3VuZCAodGl0bGUvc3VtbWl0KSBvciBmbHVzaCBvbiB0aGUgY2xpZmYgd2FsbCAoY2xpbWJpbmcpLlxuICAgIGNvbnN0IGJsb2JHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgxLCAxKTtcbiAgICB0aGlzLmJsb2JTaGFkb3dNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgbWFwOiBjcmVhdGVTb2Z0U2hhZG93VGV4dHVyZSgpLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjcyLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICBwb2x5Z29uT2Zmc2V0OiB0cnVlLFxuICAgICAgcG9seWdvbk9mZnNldEZhY3RvcjogLTEsXG4gICAgICBwb2x5Z29uT2Zmc2V0VW5pdHM6IC0xLFxuICAgIH0pO1xuICAgIHRoaXMuYmxvYlNoYWRvdyA9IG5ldyBUSFJFRS5NZXNoKGJsb2JHZW8sIHRoaXMuYmxvYlNoYWRvd01hdCk7XG4gICAgdGhpcy5ibG9iU2hhZG93LnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLmJsb2JTaGFkb3cpO1xuICB9XG5cbiAgcHVibGljIGF0dGFjaEVmZmVjdHMoc2NlbmU6IFRIUkVFLlNjZW5lLCBob2xkTG9va3VwOiBIb2xkTG9va3VwRm4pOiB2b2lkIHtcbiAgICB0aGlzLmNvbnRhY3RQdWZmcy5hZGRUb1NjZW5lKHNjZW5lKTtcbiAgICB0aGlzLmhvbGRMb29rdXAgPSBob2xkTG9va3VwO1xuICB9XG5cbiAgcHVibGljIGNsZWFyRWZmZWN0cygpOiB2b2lkIHtcbiAgICB0aGlzLmNvbnRhY3RQdWZmcy5jbGVhcigpO1xuICB9XG5cbiAgcHVibGljIGdldEhhbmRXb3JsZFBvc2l0aW9ucygpOiB7IGxlZnQ6IFRIUkVFLlZlY3RvcjM7IHJpZ2h0OiBUSFJFRS5WZWN0b3IzIH0ge1xuICAgIHJldHVybiB7IGxlZnQ6IHRoaXMubGVmdEhhbmRXb3JsZCwgcmlnaHQ6IHRoaXMucmlnaHRIYW5kV29ybGQgfTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBsb2FkKGxvYWRlcjogR0xURkxvYWRlciwgZ3JhZGllbnRNYXA6IFRIUkVFLkRhdGFUZXh0dXJlKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgZ2x0ZiA9IGF3YWl0IGxvYWRlci5sb2FkQXN5bmMoJ2Fzc2V0cy9tb2RlbHMvY2xpbWJlci5nbGInKTtcbiAgICBjb25zdCByb290ID0gZ2x0Zi5zY2VuZTtcblxuICAgIC8vIE1lcmdlIHJpZ2lkIGRpcmVjdCBtZXNoIGNoaWxkcmVuIHVuZGVyIGVhY2ggam9pbnQgaW50byAxIHZlcnRleC1jb2xvcmVkIE1lc2hcbiAgICAvLyB3aGlsZSBwcmVzZXJ2aW5nIExlZnRIYW5kIC8gUmlnaHRIYW5kIGFzIGFydGljdWxhdGVkIHdyaXN0IHBpdm90cyBmb3IgY2xpZmYtZ3JhYmJpbmchXG4gICAgY29uc3Qgc2hhcmVkQ2xpbWJlck1hdCA9IG5ldyBUSFJFRS5NZXNoVG9vbk1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmZmZmZixcbiAgICAgIHZlcnRleENvbG9yczogdHJ1ZSxcbiAgICAgIGdyYWRpZW50TWFwLFxuICAgIH0pO1xuXG4gICAgY29uc3Qgam9pbnROYW1lcyA9IFtcbiAgICAgICdQZWx2aXMnLFxuICAgICAgJ1RvcnNvJyxcbiAgICAgICdIZWFkJyxcbiAgICAgICdQb255dGFpbCcsXG4gICAgICAnTGVmdFVwcGVyQXJtJyxcbiAgICAgICdMZWZ0Rm9yZWFybScsXG4gICAgICAnUmlnaHRVcHBlckFybScsXG4gICAgICAnUmlnaHRGb3JlYXJtJyxcbiAgICAgICdMZWZ0VGhpZ2gnLFxuICAgICAgJ0xlZnRTaGluJyxcbiAgICAgICdSaWdodFRoaWdoJyxcbiAgICAgICdSaWdodFNoaW4nLFxuICAgIF07XG5cbiAgICBsZXQgbGVmdEhhbmRQaXZvdDogVEhSRUUuR3JvdXAgfCB1bmRlZmluZWQ7XG4gICAgbGV0IHJpZ2h0SGFuZFBpdm90OiBUSFJFRS5Hcm91cCB8IHVuZGVmaW5lZDtcblxuICAgIHJvb3QudXBkYXRlTWF0cml4V29ybGQodHJ1ZSk7XG4gICAgZm9yIChsZXQgaklkeCA9IDA7IGpJZHggPCBqb2ludE5hbWVzLmxlbmd0aDsgaklkeCsrKSB7XG4gICAgICBjb25zdCBqb2ludCA9IHJvb3QuZ2V0T2JqZWN0QnlOYW1lKGpvaW50TmFtZXNbaklkeF0pO1xuICAgICAgaWYgKCFqb2ludCkgY29udGludWU7XG4gICAgICBjb25zdCBkaXJlY3RNZXNoZXM6IFRIUkVFLk1lc2hbXSA9IFtdO1xuICAgICAgbGV0IHNlcGFyYXRlZEhhbmRNZXNoOiBUSFJFRS5NZXNoIHwgbnVsbCA9IG51bGw7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IGpvaW50LmNoaWxkcmVuLmxlbmd0aDsgYysrKSB7XG4gICAgICAgIGNvbnN0IGNoaWxkID0gam9pbnQuY2hpbGRyZW5bY10gYXMgVEhSRUUuTWVzaDtcbiAgICAgICAgaWYgKCFjaGlsZC5pc01lc2gpIGNvbnRpbnVlO1xuICAgICAgICBpZiAoY2hpbGQubmFtZSA9PT0gJ0xlZnRIYW5kJyB8fCBjaGlsZC5uYW1lID09PSAnUmlnaHRIYW5kJykge1xuICAgICAgICAgIHNlcGFyYXRlZEhhbmRNZXNoID0gY2hpbGQ7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgZGlyZWN0TWVzaGVzLnB1c2goY2hpbGQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChkaXJlY3RNZXNoZXMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBtZXJnZWRHZW8gPSBtZXJnZU1lc2hlc1RvVmVydGV4Q29sb3JHZW9tZXRyeShkaXJlY3RNZXNoZXMsIGpvaW50KTtcbiAgICAgICAgaWYgKG1lcmdlZEdlbykge1xuICAgICAgICAgIGNvbnN0IG1lcmdlZE1lc2ggPSBuZXcgVEhSRUUuTWVzaChtZXJnZWRHZW8sIHNoYXJlZENsaW1iZXJNYXQpO1xuICAgICAgICAgIG1lcmdlZE1lc2gubmFtZSA9IGAke2pvaW50TmFtZXNbaklkeF19X01lcmdlZGA7XG4gICAgICAgICAgbWVyZ2VkTWVzaC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICBtZXJnZWRNZXNoLnJlY2VpdmVTaGFkb3cgPSBmYWxzZTtcbiAgICAgICAgICBqb2ludC5hZGQobWVyZ2VkTWVzaCk7XG5cbiAgICAgICAgICBmb3IgKGxldCBrID0gMDsgayA8IGRpcmVjdE1lc2hlcy5sZW5ndGg7IGsrKykge1xuICAgICAgICAgICAgY29uc3Qgb2xkID0gZGlyZWN0TWVzaGVzW2tdO1xuICAgICAgICAgICAgam9pbnQucmVtb3ZlKG9sZCk7XG4gICAgICAgICAgICBvbGQuZ2VvbWV0cnkuZGlzcG9zZSgpO1xuICAgICAgICAgICAgY29uc3QgbSA9IG9sZC5tYXRlcmlhbDtcbiAgICAgICAgICAgIGlmIChBcnJheS5pc0FycmF5KG0pKSBtLmZvckVhY2goKG1tKSA9PiBtbS5kaXNwb3NlKCkpO1xuICAgICAgICAgICAgZWxzZSBtPy5kaXNwb3NlKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEV4dHJhY3QgTGVmdEhhbmQgLyBSaWdodEhhbmQgaW50byBkZWRpY2F0ZWQgd3Jpc3QgcGl2b3QgZ3JvdXBzIGF0ICgwLCAtMC4yMCwgMClcbiAgICAgIGlmIChzZXBhcmF0ZWRIYW5kTWVzaCkge1xuICAgICAgICBjb25zdCBwaXZvdCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgICAgICBwaXZvdC5uYW1lID0gYCR7c2VwYXJhdGVkSGFuZE1lc2gubmFtZX1QaXZvdGA7XG4gICAgICAgIHBpdm90LnBvc2l0aW9uLnNldCgwLCAtMC4yMCwgMCk7XG4gICAgICAgIGpvaW50LmFkZChwaXZvdCk7XG4gICAgICAgIHBpdm90LnVwZGF0ZU1hdHJpeFdvcmxkKHRydWUpO1xuXG4gICAgICAgIGNvbnN0IGhhbmRHZW8gPSBtZXJnZU1lc2hlc1RvVmVydGV4Q29sb3JHZW9tZXRyeShbc2VwYXJhdGVkSGFuZE1lc2hdLCBwaXZvdCk7XG4gICAgICAgIGlmIChoYW5kR2VvKSB7XG4gICAgICAgICAgY29uc3QgaGFuZE1lcmdlZCA9IG5ldyBUSFJFRS5NZXNoKGhhbmRHZW8sIHNoYXJlZENsaW1iZXJNYXQpO1xuICAgICAgICAgIGhhbmRNZXJnZWQubmFtZSA9IGAke3NlcGFyYXRlZEhhbmRNZXNoLm5hbWV9X01lcmdlZGA7XG4gICAgICAgICAgaGFuZE1lcmdlZC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICBoYW5kTWVyZ2VkLnJlY2VpdmVTaGFkb3cgPSBmYWxzZTtcbiAgICAgICAgICBwaXZvdC5hZGQoaGFuZE1lcmdlZCk7XG4gICAgICAgIH1cbiAgICAgICAgam9pbnQucmVtb3ZlKHNlcGFyYXRlZEhhbmRNZXNoKTtcbiAgICAgICAgc2VwYXJhdGVkSGFuZE1lc2guZ2VvbWV0cnkuZGlzcG9zZSgpO1xuICAgICAgICBjb25zdCBobSA9IHNlcGFyYXRlZEhhbmRNZXNoLm1hdGVyaWFsO1xuICAgICAgICBpZiAoQXJyYXkuaXNBcnJheShobSkpIGhtLmZvckVhY2goKG1tKSA9PiBtbS5kaXNwb3NlKCkpO1xuICAgICAgICBlbHNlIGhtPy5kaXNwb3NlKCk7XG5cbiAgICAgICAgaWYgKHNlcGFyYXRlZEhhbmRNZXNoLm5hbWUgPT09ICdMZWZ0SGFuZCcpIGxlZnRIYW5kUGl2b3QgPSBwaXZvdDtcbiAgICAgICAgZWxzZSByaWdodEhhbmRQaXZvdCA9IHBpdm90O1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZGVmYXVsdEZsYXNoRW50cmllcyA9IFt7IG1hdDogc2hhcmVkQ2xpbWJlck1hdCwgb3JpZ0NvbG9yOiBzaGFyZWRDbGltYmVyTWF0LmNvbG9yLmNsb25lKCkgfV07XG5cbiAgICB0aGlzLl90bXBCb3guc2V0RnJvbU9iamVjdChyb290KTtcbiAgICByb290LnBvc2l0aW9uLnkgLT0gdGhpcy5fdG1wQm94Lm1pbi55O1xuXG4gICAgdGhpcy5kZWZhdWx0Um9vdCA9IHJvb3Q7XG4gICAgdGhpcy5kZWZhdWx0Sm9pbnRzID0ge1xuICAgICAgcGVsdmlzOiByb290LmdldE9iamVjdEJ5TmFtZSgnUGVsdmlzJyksXG4gICAgICB0b3Jzbzogcm9vdC5nZXRPYmplY3RCeU5hbWUoJ1RvcnNvJyksXG4gICAgICBoZWFkOiByb290LmdldE9iamVjdEJ5TmFtZSgnSGVhZCcpLFxuICAgICAgcG9ueXRhaWw6IHJvb3QuZ2V0T2JqZWN0QnlOYW1lKCdQb255dGFpbCcpLFxuICAgICAgbGVmdFVwcGVyQXJtOiByb290LmdldE9iamVjdEJ5TmFtZSgnTGVmdFVwcGVyQXJtJyksXG4gICAgICBsZWZ0Rm9yZWFybTogcm9vdC5nZXRPYmplY3RCeU5hbWUoJ0xlZnRGb3JlYXJtJyksXG4gICAgICBsZWZ0SGFuZDogbGVmdEhhbmRQaXZvdCxcbiAgICAgIHJpZ2h0VXBwZXJBcm06IHJvb3QuZ2V0T2JqZWN0QnlOYW1lKCdSaWdodFVwcGVyQXJtJyksXG4gICAgICByaWdodEZvcmVhcm06IHJvb3QuZ2V0T2JqZWN0QnlOYW1lKCdSaWdodEZvcmVhcm0nKSxcbiAgICAgIHJpZ2h0SGFuZDogcmlnaHRIYW5kUGl2b3QsXG4gICAgICBsZWZ0VGhpZ2g6IHJvb3QuZ2V0T2JqZWN0QnlOYW1lKCdMZWZ0VGhpZ2gnKSxcbiAgICAgIGxlZnRTaGluOiByb290LmdldE9iamVjdEJ5TmFtZSgnTGVmdFNoaW4nKSxcbiAgICAgIHJpZ2h0VGhpZ2g6IHJvb3QuZ2V0T2JqZWN0QnlOYW1lKCdSaWdodFRoaWdoJyksXG4gICAgICByaWdodFNoaW46IHJvb3QuZ2V0T2JqZWN0QnlOYW1lKCdSaWdodFNoaW4nKSxcbiAgICB9O1xuXG4gICAgdGhpcy5hY3RpdmF0ZURlZmF1bHRNb2RlbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhY3RpdmF0ZURlZmF1bHRNb2RlbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVSb290KSB7XG4gICAgICB0aGlzLmJvZHlQaXZvdC5yZW1vdmUodGhpcy5hY3RpdmVSb290KTtcbiAgICB9XG4gICAgdGhpcy5hY3RpdmVSb290ID0gdGhpcy5kZWZhdWx0Um9vdDtcbiAgICB0aGlzLmFjdGl2ZUZsYXNoRW50cmllcyA9IHRoaXMuZGVmYXVsdEZsYXNoRW50cmllcztcbiAgICB0aGlzLmlzQ3VzdG9tQXZhdGFyID0gZmFsc2U7XG4gICAgdGhpcy5hdmF0YXJOYW1lID0gREVGQVVMVF9BVkFUQVJfTkFNRTtcbiAgICB0aGlzLnVzZUJsb2JTaGFkb3cgPSBmYWxzZTtcbiAgICB0aGlzLmJsb2JTaGFkb3cudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMubGFzdEZsYXNoQW1vdW50ID0gLTE7XG4gICAgdGhpcy5zZXRIaXRGbGFzaCgwKTtcbiAgICBpZiAodGhpcy5hY3RpdmVSb290KSB7XG4gICAgICB0aGlzLmFjdGl2ZVJvb3QucG9zaXRpb24uc2V0KDAsIHRoaXMuYWN0aXZlUm9vdC5wb3NpdGlvbi55LCAwKTtcbiAgICAgIHRoaXMuYWN0aXZlUm9vdC5zY2FsZS5zZXQoMSwgMSwgMSk7XG4gICAgICB0aGlzLmFjdGl2ZVJvb3QudmlzaWJsZSA9IHRoaXMuaXNCbGlua1Zpc2libGU7XG4gICAgICB0aGlzLmJvZHlQaXZvdC5hZGQodGhpcy5hY3RpdmVSb290KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzZXRUb0RlZmF1bHQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY3VzdG9tUm9vdCkge1xuICAgICAgdGhpcy5ib2R5UGl2b3QucmVtb3ZlKHRoaXMuY3VzdG9tUm9vdCk7XG4gICAgICBkaXNwb3NlT2JqZWN0VHJlZSh0aGlzLmN1c3RvbVJvb3QpO1xuICAgICAgdGhpcy5jdXN0b21Sb290ID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy52cm1Cb25lcyA9IHt9O1xuICAgIHRoaXMudnJtRmluZ2VycyA9IFtdO1xuICAgIHRoaXMudnJtSGFuZEJhc2lzID0geyBsZWZ0OiBudWxsLCByaWdodDogbnVsbCB9O1xuICAgIHRoaXMuaGFzVnJtQm9uZXMgPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2YXRlRGVmYXVsdE1vZGVsKCk7XG4gIH1cblxuICBwcml2YXRlIGNhbGlicmF0ZVZybUhhbmRzQW5kRmluZ2VycyhcbiAgICB3cmFwcGVyOiBUSFJFRS5PYmplY3QzRCxcbiAgICBtYXBwZWQ6IFBhcnRpYWw8UmVjb3JkPFZybUJvbmVLZXksIE1hcHBlZEJvbmU+PixcbiAgICBmaW5nZXJOb2RlczogUGFydGlhbDxSZWNvcmQ8RmluZ2VyQm9uZUtleSwgVEhSRUUuT2JqZWN0M0Q+PixcbiAgKToge1xuICAgIGZpbmdlcnM6IE1hcHBlZEZpbmdlckJvbmVbXTtcbiAgICBoYW5kQmFzaXM6IHsgbGVmdDogSGFuZExvY2FsQmFzaXMgfCBudWxsOyByaWdodDogSGFuZExvY2FsQmFzaXMgfCBudWxsIH07XG4gIH0ge1xuICAgIC8vIEF0IHRoaXMgcG9pbnQsIGB3cmFwcGVyYCBpcyBpbiBpdHMgY2Fub25pY2FsIHJlc3QgVC1wb3NlIGZhY2luZyAtWjpcbiAgICAvLyBMZWZ0IGFybSBwb2ludHMgLVgsIHJpZ2h0IGFybSBwb2ludHMgK1gsIHBhbG1zIGZhY2UgLVkuXG4gICAgd3JhcHBlci51cGRhdGVNYXRyaXhXb3JsZCh0cnVlKTtcbiAgICBjb25zdCBpbnZRID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKTtcbiAgICBjb25zdCB3b3JsZFEgPSBuZXcgVEhSRUUuUXVhdGVybmlvbigpO1xuICAgIGNvbnN0IHBBID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgICBjb25zdCBwQiA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG5cbiAgICBjb25zdCBidWlsZEhhbmRCYXNpcyA9IChzaWRlOiAnbGVmdCcgfCAncmlnaHQnKTogSGFuZExvY2FsQmFzaXMgfCBudWxsID0+IHtcbiAgICAgIGNvbnN0IGhhbmRCb25lID0gbWFwcGVkW3NpZGUgPT09ICdsZWZ0JyA/ICdsZWZ0SGFuZCcgOiAncmlnaHRIYW5kJ107XG4gICAgICBpZiAoIWhhbmRCb25lKSByZXR1cm4gbnVsbDtcbiAgICAgIGhhbmRCb25lLm5vZGUuZ2V0V29ybGRRdWF0ZXJuaW9uKHdvcmxkUSk7XG4gICAgICBpbnZRLmNvcHkod29ybGRRKS5pbnZlcnQoKTtcblxuICAgICAgLy8gRmluZ2VyIGRpcmVjdGlvbiBpbiB3cmFwcGVyIHNwYWNlOiB1c2UgbWlkZGxlUHJveGltYWwgLSBoYW5kIGlmIGF2YWlsYWJsZSwgZWxzZSAtWCAvICtYXG4gICAgICBjb25zdCBtaWRQcm94ID0gZmluZ2VyTm9kZXNbc2lkZSA9PT0gJ2xlZnQnID8gJ2xlZnRNaWRkbGVQcm94aW1hbCcgOiAncmlnaHRNaWRkbGVQcm94aW1hbCddO1xuICAgICAgY29uc3QgZmluZ2VyV29ybGQgPSBuZXcgVEhSRUUuVmVjdG9yMyhzaWRlID09PSAnbGVmdCcgPyAtMSA6IDEsIDAsIDApO1xuICAgICAgaWYgKG1pZFByb3gpIHtcbiAgICAgICAgaGFuZEJvbmUubm9kZS5nZXRXb3JsZFBvc2l0aW9uKHBBKTtcbiAgICAgICAgbWlkUHJveC5nZXRXb3JsZFBvc2l0aW9uKHBCKTtcbiAgICAgICAgcEIuc3ViKHBBKTtcbiAgICAgICAgaWYgKHBCLmxlbmd0aFNxKCkgPiAxZS02KSB7XG4gICAgICAgICAgZmluZ2VyV29ybGQuY29weShwQikubm9ybWFsaXplKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGNvbnN0IHBhbG1Xb3JsZCA9IG5ldyBUSFJFRS5WZWN0b3IzKDAsIC0xLCAwKTtcblxuICAgICAgY29uc3QgZmluZ2VyRGlyID0gZmluZ2VyV29ybGQuY2xvbmUoKS5hcHBseVF1YXRlcm5pb24oaW52USkubm9ybWFsaXplKCk7XG4gICAgICBjb25zdCBwYWxtRGlyID0gcGFsbVdvcmxkLmNsb25lKCkuYXBwbHlRdWF0ZXJuaW9uKGludlEpO1xuICAgICAgLy8gR3JhbS1TY2htaWR0IG9ydGhvZ29uYWxpemUgcGFsbURpciBhZ2FpbnN0IGZpbmdlckRpclxuICAgICAgcGFsbURpci5hZGRTY2FsZWRWZWN0b3IoZmluZ2VyRGlyLCAtcGFsbURpci5kb3QoZmluZ2VyRGlyKSk7XG4gICAgICBpZiAocGFsbURpci5sZW5ndGhTcSgpIDwgMWUtNikge1xuICAgICAgICBwYWxtRGlyLnNldCgwLCAtMSwgMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwYWxtRGlyLm5vcm1hbGl6ZSgpO1xuICAgICAgfVxuICAgICAgY29uc3Qgc2lkZURpciA9IG5ldyBUSFJFRS5WZWN0b3IzKCkuY3Jvc3NWZWN0b3JzKGZpbmdlckRpciwgcGFsbURpcikubm9ybWFsaXplKCk7XG4gICAgICByZXR1cm4geyBmaW5nZXJEaXIsIHBhbG1EaXIsIHNpZGVEaXIgfTtcbiAgICB9O1xuXG4gICAgY29uc3QgaGFuZEJhc2lzID0ge1xuICAgICAgbGVmdDogYnVpbGRIYW5kQmFzaXMoJ2xlZnQnKSxcbiAgICAgIHJpZ2h0OiBidWlsZEhhbmRCYXNpcygncmlnaHQnKSxcbiAgICB9O1xuXG4gICAgLy8gQ2FsaWJyYXRlIGV4YWN0IGxvY2FsIGN1cmwgYXhpcyBmb3IgZXZlcnkgZGV0ZWN0ZWQgZmluZ2VyIGJvbmUgZnJvbSB3cmFwcGVyIHJlc3QgcG9zZVxuICAgIGNvbnN0IGZpbmdlcnM6IE1hcHBlZEZpbmdlckJvbmVbXSA9IFtdO1xuICAgIGNvbnN0IGxlZnRDdXJsV3JhcHBlciA9IG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAsIDEpO1xuICAgIGNvbnN0IHJpZ2h0Q3VybFdyYXBwZXIgPSBuZXcgVEhSRUUuVmVjdG9yMygwLCAwLCAtMSk7XG4gICAgY29uc3QgbGVmdFRodW1iQ3VybFdyYXBwZXIgPSBuZXcgVEhSRUUuVmVjdG9yMygwLCAwLjY1LCAwLjc2KS5ub3JtYWxpemUoKTtcbiAgICBjb25zdCByaWdodFRodW1iQ3VybFdyYXBwZXIgPSBuZXcgVEhSRUUuVmVjdG9yMygwLCAtMC42NSwgLTAuNzYpLm5vcm1hbGl6ZSgpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBGSU5HRVJfQk9ORV9LRVlTLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBrZXkgPSBGSU5HRVJfQk9ORV9LRVlTW2ldO1xuICAgICAgY29uc3Qgbm9kZSA9IGZpbmdlck5vZGVzW2tleV07XG4gICAgICBpZiAoIW5vZGUpIGNvbnRpbnVlO1xuICAgICAgY29uc3Qgc2lkZTogJ2xlZnQnIHwgJ3JpZ2h0JyA9IGtleS5zdGFydHNXaXRoKCdsZWZ0JykgPyAnbGVmdCcgOiAncmlnaHQnO1xuICAgICAgY29uc3QgaXNUaHVtYiA9IGtleS5pbmNsdWRlcygnVGh1bWInKTtcbiAgICAgIGNvbnN0IHNlZ21lbnQ6IDAgfCAxIHwgMiA9IGtleS5lbmRzV2l0aCgnUHJveGltYWwnKSA/IDAgOiBrZXkuZW5kc1dpdGgoJ0ludGVybWVkaWF0ZScpID8gMSA6IDI7XG5cbiAgICAgIG5vZGUuZ2V0V29ybGRRdWF0ZXJuaW9uKHdvcmxkUSk7XG4gICAgICBpbnZRLmNvcHkod29ybGRRKS5pbnZlcnQoKTtcbiAgICAgIGNvbnN0IHdyYXBwZXJBeGlzID0gaXNUaHVtYlxuICAgICAgICA/IHNpZGUgPT09ICdsZWZ0J1xuICAgICAgICAgID8gbGVmdFRodW1iQ3VybFdyYXBwZXJcbiAgICAgICAgICA6IHJpZ2h0VGh1bWJDdXJsV3JhcHBlclxuICAgICAgICA6IHNpZGUgPT09ICdsZWZ0J1xuICAgICAgICAgID8gbGVmdEN1cmxXcmFwcGVyXG4gICAgICAgICAgOiByaWdodEN1cmxXcmFwcGVyO1xuICAgICAgY29uc3QgbG9jYWxDdXJsQXhpcyA9IHdyYXBwZXJBeGlzLmNsb25lKCkuYXBwbHlRdWF0ZXJuaW9uKGludlEpLm5vcm1hbGl6ZSgpO1xuXG4gICAgICBmaW5nZXJzLnB1c2goe1xuICAgICAgICBrZXksXG4gICAgICAgIG5vZGUsXG4gICAgICAgIHJlc3RRdWF0OiBub2RlLnF1YXRlcm5pb24uY2xvbmUoKSxcbiAgICAgICAgc2lkZSxcbiAgICAgICAgaXNUaHVtYixcbiAgICAgICAgc2VnbWVudCxcbiAgICAgICAgbG9jYWxDdXJsQXhpcyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHJldHVybiB7IGZpbmdlcnMsIGhhbmRCYXNpcyB9O1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5hbGl6ZUN1c3RvbUF2YXRhcihcbiAgICBpbm5lcjogVEhSRUUuT2JqZWN0M0QsXG4gICAgbWFwcGVkOiBQYXJ0aWFsPFJlY29yZDxWcm1Cb25lS2V5LCBNYXBwZWRCb25lPj4sXG4gICAgZmluZ2VyTm9kZXM6IFBhcnRpYWw8UmVjb3JkPEZpbmdlckJvbmVLZXksIFRIUkVFLk9iamVjdDNEPj4sXG4gICAgZGlzcGxheU5hbWU6IHN0cmluZyxcbiAgICBmYWNlc1Bvc2l0aXZlWjogYm9vbGVhbixcbiAgKTogeyBuYW1lOiBzdHJpbmc7IGJvbmVDb3VudDogbnVtYmVyIH0ge1xuICAgIC8vIERvd25zY2FsZSBvdmVyc2l6ZWQgdGV4dHVyZXMgKD4xMDI0cHgpICYgc3dpdGNoIHRvIGZhc3QgbWlwbWFwIGZpbHRlclxuICAgIG9wdGltaXplQ3VzdG9tVGV4dHVyZXMoaW5uZXIpO1xuXG4gICAgLy8gTWVhc3VyZSB0b3RhbCB0cmlhbmdsZSBjb3VudCB0byBkZWNpZGUgd2hldGhlciByZWFsLXRpbWUgc2hhZG93IHNraW5uaW5nIGlzIGFmZm9yZGFibGVcbiAgICBsZXQgdG90YWxUcmlzID0gMDtcbiAgICBpbm5lci50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICBjb25zdCBtZXNoID0gb2JqIGFzIFRIUkVFLk1lc2g7XG4gICAgICBpZiAoIW1lc2guaXNNZXNoIHx8ICFtZXNoLmdlb21ldHJ5KSByZXR1cm47XG4gICAgICBjb25zdCBpZHggPSBtZXNoLmdlb21ldHJ5LmluZGV4O1xuICAgICAgY29uc3QgcG9zID0gbWVzaC5nZW9tZXRyeS5nZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJyk7XG4gICAgICBpZiAoaWR4KSB0b3RhbFRyaXMgKz0gaWR4LmNvdW50IC8gMztcbiAgICAgIGVsc2UgaWYgKHBvcykgdG90YWxUcmlzICs9IHBvcy5jb3VudCAvIDM7XG4gICAgfSk7XG4gICAgY29uc3QgdXNlUmVhbHRpbWVTaGFkb3cgPSB0b3RhbFRyaXMgPD0gSElHSF9QT0xZX1NIQURPV19USFJFU0hPTEQ7XG5cbiAgICAvLyBXcmFwIGxvYWRlZCBtb2RlbCBpbiBhIG5vcm1hbGl6ZWQgY29udGFpbmVyXG4gICAgY29uc3Qgd3JhcHBlciA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIGlubmVyLnJvdGF0aW9uLnkgPSBmYWNlc1Bvc2l0aXZlWiA/IE1hdGguUEkgOiAwO1xuICAgIHdyYXBwZXIuYWRkKGlubmVyKTtcblxuICAgIC8vIENvbmZpZ3VyZSBtZXNoZXMgJiBjb2xsZWN0IGZsYXNoIG1hdGVyaWFsc1xuICAgIGNvbnN0IGZsYXNoRW50cmllczogRmxhc2hFbnRyeVtdID0gW107XG4gICAgY29uc3Qgc2Vlbk1hdHMgPSBuZXcgU2V0PFRIUkVFLk1hdGVyaWFsPigpO1xuICAgIGlubmVyLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgIGNvbnN0IG1lc2ggPSBvYmogYXMgVEhSRUUuTWVzaDtcbiAgICAgIGlmIChtZXNoLmlzTWVzaCkge1xuICAgICAgICBpZiAoKG9iaiBhcyBUSFJFRS5Ta2lubmVkTWVzaCkuaXNTa2lubmVkTWVzaCkge1xuICAgICAgICAgIG1lc2guZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG1hdHMgPSBBcnJheS5pc0FycmF5KG1lc2gubWF0ZXJpYWwpID8gbWVzaC5tYXRlcmlhbCA6IFttZXNoLm1hdGVyaWFsXTtcbiAgICAgICAgbGV0IGlzT3BhcXVlID0gdHJ1ZTtcbiAgICAgICAgZm9yIChjb25zdCBtIG9mIG1hdHMpIHtcbiAgICAgICAgICBpZiAoIW0pIGNvbnRpbnVlO1xuICAgICAgICAgIGlmIChtLnRyYW5zcGFyZW50ICYmIG0ub3BhY2l0eSA8IDAuODUpIGlzT3BhcXVlID0gZmFsc2U7XG4gICAgICAgICAgaWYgKCFzZWVuTWF0cy5oYXMobSkpIHtcbiAgICAgICAgICAgIHNlZW5NYXRzLmFkZChtKTtcbiAgICAgICAgICAgIGNvbnN0IGNvbG9yZWQgPSBtIGFzIFRIUkVFLk1hdGVyaWFsICYgeyBjb2xvcj86IFRIUkVFLkNvbG9yIH07XG4gICAgICAgICAgICBpZiAoY29sb3JlZC5jb2xvcikge1xuICAgICAgICAgICAgICBmbGFzaEVudHJpZXMucHVzaCh7IG1hdDogY29sb3JlZCwgb3JpZ0NvbG9yOiBjb2xvcmVkLmNvbG9yLmNsb25lKCkgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIG1lc2guY2FzdFNoYWRvdyA9IHVzZVJlYWx0aW1lU2hhZG93ICYmIGlzT3BhcXVlO1xuICAgICAgICBtZXNoLnJlY2VpdmVTaGFkb3cgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIE5vcm1hbGl6ZSBzY2FsZSBhbmQgZ3JvdW5kIGZlZXQgYXQgeSA9IDBcbiAgICB3cmFwcGVyLnVwZGF0ZU1hdHJpeFdvcmxkKHRydWUpO1xuICAgIHRoaXMuX3RtcEJveC5zZXRGcm9tT2JqZWN0KGlubmVyKTtcbiAgICB0aGlzLl90bXBCb3guZ2V0U2l6ZSh0aGlzLl90bXBTaXplKTtcbiAgICB0aGlzLl90bXBCb3guZ2V0Q2VudGVyKHRoaXMuX3RtcENlbnRlcik7XG5cbiAgICBsZXQgbWVhc3VyZWRIZWlnaHQgPSB0aGlzLl90bXBTaXplLnk7XG4gICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUobWVhc3VyZWRIZWlnaHQpIHx8IG1lYXN1cmVkSGVpZ2h0IDwgMC4wNSkge1xuICAgICAgbWVhc3VyZWRIZWlnaHQgPSBUQVJHRVRfQVZBVEFSX0hFSUdIVDtcbiAgICB9XG5cbiAgICBjb25zdCBzY2FsZSA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChUQVJHRVRfQVZBVEFSX0hFSUdIVCAvIG1lYXN1cmVkSGVpZ2h0LCAwLjAxLCAyNSk7XG4gICAgaW5uZXIuc2NhbGUuc2V0U2NhbGFyKHNjYWxlKTtcbiAgICB3cmFwcGVyLnVwZGF0ZU1hdHJpeFdvcmxkKHRydWUpO1xuXG4gICAgdGhpcy5fdG1wQm94LnNldEZyb21PYmplY3QoaW5uZXIpO1xuICAgIHRoaXMuX3RtcEJveC5nZXRDZW50ZXIodGhpcy5fdG1wQ2VudGVyKTtcbiAgICBpbm5lci5wb3NpdGlvbi54IC09IHRoaXMuX3RtcENlbnRlci54O1xuICAgIGlubmVyLnBvc2l0aW9uLnogLT0gdGhpcy5fdG1wQ2VudGVyLno7XG4gICAgaW5uZXIucG9zaXRpb24ueSAtPSB0aGlzLl90bXBCb3gubWluLnk7XG5cbiAgICAvLyBDYWxpYnJhdGUgaGFuZCBsb2NhbCBiYXNpcyAmIGZpbmdlciBjdXJsIGF4ZXMgd2hpbGUgbW9kZWwgaXMgaW4gY2Fub25pY2FsIHJlc3QgcG9zZVxuICAgIGNvbnN0IHsgZmluZ2VycywgaGFuZEJhc2lzIH0gPSB0aGlzLmNhbGlicmF0ZVZybUhhbmRzQW5kRmluZ2Vycyh3cmFwcGVyLCBtYXBwZWQsIGZpbmdlck5vZGVzKTtcblxuICAgIC8vIFN3YXAgYWN0aXZlIG1vZGVsICYgZGlzcG9zZSBwcmV2aW91cyBjdXN0b20gbW9kZWxcbiAgICBpZiAodGhpcy5jdXN0b21Sb290KSB7XG4gICAgICB0aGlzLmJvZHlQaXZvdC5yZW1vdmUodGhpcy5jdXN0b21Sb290KTtcbiAgICAgIGRpc3Bvc2VPYmplY3RUcmVlKHRoaXMuY3VzdG9tUm9vdCk7XG4gICAgICB0aGlzLmN1c3RvbVJvb3QgPSBudWxsO1xuICAgIH1cbiAgICBpZiAodGhpcy5hY3RpdmVSb290KSB7XG4gICAgICB0aGlzLmJvZHlQaXZvdC5yZW1vdmUodGhpcy5hY3RpdmVSb290KTtcbiAgICB9XG5cbiAgICB0aGlzLmN1c3RvbVJvb3QgPSB3cmFwcGVyO1xuICAgIHRoaXMuYWN0aXZlUm9vdCA9IHdyYXBwZXI7XG4gICAgdGhpcy5hY3RpdmVGbGFzaEVudHJpZXMgPSBmbGFzaEVudHJpZXM7XG4gICAgdGhpcy52cm1Cb25lcyA9IG1hcHBlZDtcbiAgICB0aGlzLnZybUZpbmdlcnMgPSBmaW5nZXJzO1xuICAgIHRoaXMudnJtSGFuZEJhc2lzID0gaGFuZEJhc2lzO1xuICAgIHRoaXMuaGFzVnJtQm9uZXMgPSBPYmplY3Qua2V5cyhtYXBwZWQpLmxlbmd0aCA+PSAzO1xuICAgIHRoaXMudnJtSXMxMCA9IGZhY2VzUG9zaXRpdmVaO1xuICAgIHRoaXMuaXNDdXN0b21BdmF0YXIgPSB0cnVlO1xuICAgIHRoaXMuYXZhdGFyTmFtZSA9IGRpc3BsYXlOYW1lO1xuICAgIHRoaXMudXNlQmxvYlNoYWRvdyA9ICF1c2VSZWFsdGltZVNoYWRvdztcbiAgICB0aGlzLmxhc3RGbGFzaEFtb3VudCA9IC0xO1xuICAgIHRoaXMuc2V0SGl0Rmxhc2goMCk7XG4gICAgd3JhcHBlci52aXNpYmxlID0gdGhpcy5pc0JsaW5rVmlzaWJsZTtcbiAgICB0aGlzLmJvZHlQaXZvdC5hZGQod3JhcHBlcik7XG4gICAgdGhpcy51cGRhdGVCbG9iU2hhZG93KHRoaXMubGFzdEFuaW1Nb2RlLCAwLCAwKTtcblxuICAgIHJldHVybiB7IG5hbWU6IGRpc3BsYXlOYW1lLCBib25lQ291bnQ6IE9iamVjdC5rZXlzKG1hcHBlZCkubGVuZ3RoICsgZmluZ2Vycy5sZW5ndGggfTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBsb2FkVnJtRnJvbUJ1ZmZlcihcbiAgICBidWZmZXI6IEFycmF5QnVmZmVyLFxuICAgIGZpbGVOYW1lOiBzdHJpbmcsXG4gICk6IFByb21pc2U8eyBuYW1lOiBzdHJpbmc7IGJvbmVDb3VudDogbnVtYmVyIH0+IHtcbiAgICBjb25zdCBsb2FkZXIgPSBuZXcgR0xURkxvYWRlcigpO1xuICAgIGNvbnN0IGdsdGYgPSBhd2FpdCBuZXcgUHJvbWlzZTxHTFRGPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICBsb2FkZXIucGFyc2UoYnVmZmVyLCAnJywgcmVzb2x2ZSwgKGVycikgPT4gcmVqZWN0KGVycikpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgcGFyc2VySnNvbiA9IChnbHRmLnBhcnNlciBhcyB1bmtub3duIGFzIHtcbiAgICAgIGpzb24/OiB7XG4gICAgICAgIGV4dGVuc2lvbnM/OiB7XG4gICAgICAgICAgVlJNPzoge1xuICAgICAgICAgICAgbWV0YT86IHsgdGl0bGU/OiBzdHJpbmcgfTtcbiAgICAgICAgICAgIGh1bWFub2lkPzogeyBodW1hbkJvbmVzPzogQXJyYXk8eyBib25lOiBzdHJpbmc7IG5vZGU6IG51bWJlciB9PiB9O1xuICAgICAgICAgIH07XG4gICAgICAgICAgVlJNQ192cm0/OiB7XG4gICAgICAgICAgICBtZXRhPzogeyBuYW1lPzogc3RyaW5nIH07XG4gICAgICAgICAgICBodW1hbm9pZD86IHsgaHVtYW5Cb25lcz86IFJlY29yZDxzdHJpbmcsIHsgbm9kZTogbnVtYmVyIH0+IH07XG4gICAgICAgICAgfTtcbiAgICAgICAgfTtcbiAgICAgIH07XG4gICAgfSkuanNvbjtcblxuICAgIGNvbnN0IHZybTAgPSBwYXJzZXJKc29uPy5leHRlbnNpb25zPy5WUk07XG4gICAgY29uc3QgdnJtMSA9IHBhcnNlckpzb24/LmV4dGVuc2lvbnM/LlZSTUNfdnJtO1xuICAgIC8vIFZSTSAwLjAgbW9kZWxzIGZhY2UgLVogbmF0aXZlbHkgaW4gZ2xURiBzcGFjZTsgVlJNIDEuMCAoYW5kIHN0YW5kYXJkIGdsVEYgMi4wKSBmYWNlICtaLlxuICAgIGNvbnN0IGlzVnJtMCA9IEJvb2xlYW4odnJtMCAmJiAhdnJtMSk7XG4gICAgY29uc3QgaXNWcm0xMCA9ICFpc1ZybTA7XG5cbiAgICAvLyBEZXRlcm1pbmUgZGlzcGxheSBuYW1lXG4gICAgY29uc3QgY2xlYW5GaWxlTmFtZSA9IGZpbGVOYW1lLnJlcGxhY2UoL1xcLih2cm18Z2xiKSQvaSwgJycpLnRyaW0oKTtcbiAgICBjb25zdCBkaXNwbGF5TmFtZSA9XG4gICAgICAodnJtMD8ubWV0YT8udGl0bGUgJiYgdnJtMC5tZXRhLnRpdGxlLnRyaW0oKSkgfHxcbiAgICAgICh2cm0xPy5tZXRhPy5uYW1lICYmIHZybTEubWV0YS5uYW1lLnRyaW0oKSkgfHxcbiAgICAgIGNsZWFuRmlsZU5hbWUgfHxcbiAgICAgICdcdTMwQUJcdTMwQjlcdTMwQkZcdTMwRTBcdTMwQTJcdTMwRDBcdTMwQkZcdTMwRkMnO1xuXG4gICAgLy8gTWFwIGh1bWFub2lkIGJvbmVzIChib2R5ICsgaGFuZHMgKyBmaW5nZXJzKVxuICAgIGNvbnN0IG1hcHBlZDogUGFydGlhbDxSZWNvcmQ8VnJtQm9uZUtleSwgTWFwcGVkQm9uZT4+ID0ge307XG4gICAgY29uc3QgZmluZ2VyTm9kZXM6IFBhcnRpYWw8UmVjb3JkPEZpbmdlckJvbmVLZXksIFRIUkVFLk9iamVjdDNEPj4gPSB7fTtcbiAgICBjb25zdCB3YW50ZWRLZXlzID0gbmV3IFNldDxWcm1Cb25lS2V5PihbXG4gICAgICAnaGlwcycsICdzcGluZScsICdjaGVzdCcsICduZWNrJywgJ2hlYWQnLFxuICAgICAgJ2xlZnRVcHBlckFybScsICdsZWZ0TG93ZXJBcm0nLCAnbGVmdEhhbmQnLFxuICAgICAgJ3JpZ2h0VXBwZXJBcm0nLCAncmlnaHRMb3dlckFybScsICdyaWdodEhhbmQnLFxuICAgICAgJ2xlZnRVcHBlckxlZycsICdsZWZ0TG93ZXJMZWcnLCAncmlnaHRVcHBlckxlZycsICdyaWdodExvd2VyTGVnJyxcbiAgICBdKTtcblxuICAgIGNvbnN0IHJlZ2lzdGVyQm9uZSA9IChrZXk6IFZybUJvbmVLZXksIG5vZGU6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCB8IHVuZGVmaW5lZCkgPT4ge1xuICAgICAgaWYgKCFub2RlIHx8IG1hcHBlZFtrZXldKSByZXR1cm47XG4gICAgICBtYXBwZWRba2V5XSA9IHtcbiAgICAgICAgbm9kZSxcbiAgICAgICAgcmVzdFF1YXQ6IG5vZGUucXVhdGVybmlvbi5jbG9uZSgpLFxuICAgICAgICByZXN0UG9zWTogbm9kZS5wb3NpdGlvbi55LFxuICAgICAgfTtcbiAgICB9O1xuXG4gICAgY29uc3QgcmVnaXN0ZXJBbnlIdW1hbkJvbmUgPSAocmF3S2V5OiBzdHJpbmcsIG5vZGU6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCB8IHVuZGVmaW5lZCkgPT4ge1xuICAgICAgaWYgKCFub2RlKSByZXR1cm47XG4gICAgICBpZiAod2FudGVkS2V5cy5oYXMocmF3S2V5IGFzIFZybUJvbmVLZXkpKSB7XG4gICAgICAgIHJlZ2lzdGVyQm9uZShyYXdLZXkgYXMgVnJtQm9uZUtleSwgbm9kZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGZpbmdlcktleSA9IChWUk0xX0ZJTkdFUl9BTElBU1tyYXdLZXldID8/IHJhd0tleSkgYXMgRmluZ2VyQm9uZUtleTtcbiAgICAgIGlmIChGSU5HRVJfS0VZX1NFVC5oYXMoZmluZ2VyS2V5KSAmJiAhZmluZ2VyTm9kZXNbZmluZ2VyS2V5XSkge1xuICAgICAgICBmaW5nZXJOb2Rlc1tmaW5nZXJLZXldID0gbm9kZTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgaWYgKHZybTA/Lmh1bWFub2lkPy5odW1hbkJvbmVzICYmIEFycmF5LmlzQXJyYXkodnJtMC5odW1hbm9pZC5odW1hbkJvbmVzKSkge1xuICAgICAgZm9yIChjb25zdCBoYiBvZiB2cm0wLmh1bWFub2lkLmh1bWFuQm9uZXMpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBoYi5ub2RlICE9PSAnbnVtYmVyJykgY29udGludWU7XG4gICAgICAgIGNvbnN0IHJhd0tleSA9IGhiLmJvbmU7XG4gICAgICAgIGlmICghd2FudGVkS2V5cy5oYXMocmF3S2V5IGFzIFZybUJvbmVLZXkpICYmICFGSU5HRVJfS0VZX1NFVC5oYXMocmF3S2V5KSkgY29udGludWU7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgY29uc3Qgbm9kZSA9IChhd2FpdCBnbHRmLnBhcnNlci5nZXREZXBlbmRlbmN5KCdub2RlJywgaGIubm9kZSkpIGFzIFRIUkVFLk9iamVjdDNEO1xuICAgICAgICAgIHJlZ2lzdGVyQW55SHVtYW5Cb25lKHJhd0tleSwgbm9kZSk7XG4gICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgIC8vIElnbm9yZSBtaXNzaW5nIG5vZGVcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodnJtMT8uaHVtYW5vaWQ/Lmh1bWFuQm9uZXMpIHtcbiAgICAgIGZvciAoY29uc3QgW2JvbmVOYW1lLCBpbmZvXSBvZiBPYmplY3QuZW50cmllcyh2cm0xLmh1bWFub2lkLmh1bWFuQm9uZXMpKSB7XG4gICAgICAgIGlmICh0eXBlb2YgaW5mbz8ubm9kZSAhPT0gJ251bWJlcicpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBhbGlhc2VkID0gVlJNMV9GSU5HRVJfQUxJQVNbYm9uZU5hbWVdID8/IGJvbmVOYW1lO1xuICAgICAgICBpZiAoIXdhbnRlZEtleXMuaGFzKGJvbmVOYW1lIGFzIFZybUJvbmVLZXkpICYmICFGSU5HRVJfS0VZX1NFVC5oYXMoYWxpYXNlZCkpIGNvbnRpbnVlO1xuICAgICAgICB0cnkge1xuICAgICAgICAgIGNvbnN0IG5vZGUgPSAoYXdhaXQgZ2x0Zi5wYXJzZXIuZ2V0RGVwZW5kZW5jeSgnbm9kZScsIGluZm8ubm9kZSkpIGFzIFRIUkVFLk9iamVjdDNEO1xuICAgICAgICAgIHJlZ2lzdGVyQW55SHVtYW5Cb25lKGJvbmVOYW1lLCBub2RlKTtcbiAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgLy8gSWdub3JlIG1pc3Npbmcgbm9kZVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRmFsbGJhY2s6IG1hdGNoIGJ5IHN0YW5kYXJkIGh1bWFub2lkIGJvbmUgbmFtZXMgaWYgVlJNIGV4dGVuc2lvbiB3YXMgYWJzZW50IG9yIHBhcnRpYWxcbiAgICBpZiAoT2JqZWN0LmtleXMobWFwcGVkKS5sZW5ndGggPCA0KSB7XG4gICAgICBnbHRmLnNjZW5lLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgaWYgKCFvYmoubmFtZSkgcmV0dXJuO1xuICAgICAgICBmb3IgKGNvbnN0IGtleSBvZiB3YW50ZWRLZXlzKSB7XG4gICAgICAgICAgaWYgKG1hcHBlZFtrZXldKSBjb250aW51ZTtcbiAgICAgICAgICBjb25zdCBwYXR0ZXJucyA9IEZBTExCQUNLX0JPTkVfUEFUVEVSTlNba2V5XTtcbiAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBhdHRlcm5zLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBpZiAocGF0dGVybnNbaV0udGVzdChvYmoubmFtZSkpIHtcbiAgICAgICAgICAgICAgcmVnaXN0ZXJCb25lKGtleSwgb2JqKTtcbiAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5maW5hbGl6ZUN1c3RvbUF2YXRhcihnbHRmLnNjZW5lLCBtYXBwZWQsIGZpbmdlck5vZGVzLCBkaXNwbGF5TmFtZSwgaXNWcm0xMCk7XG4gIH1cblxuICBwdWJsaWMgcmVzZXRQb3NlUm90YXRpb24ocm90WTogbnVtYmVyLCBtb2RlPzogQ2xpbWJlckFuaW1Nb2RlKTogdm9pZCB7XG4gICAgdGhpcy5ncm91cC5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgdGhpcy5ib2R5UGl2b3Qucm90YXRpb24uc2V0KDAsIHJvdFksIDApO1xuICAgIHRoaXMuYm9keVBpdm90LnBvc2l0aW9uLnNldCgwLCAwLCBtb2RlID09PSAnY2xpbWJpbmcnIHx8IG1vZGUgPT09ICdoaXQnID8gKHRoaXMuaXNDdXN0b21BdmF0YXIgPyAtMC4wOSA6IC0wLjEwKSA6IDApO1xuICAgIGlmIChtb2RlKSB7XG4gICAgICB0aGlzLmxhc3RBbmltTW9kZSA9IG1vZGU7XG4gICAgICB0aGlzLnVwZGF0ZUJsb2JTaGFkb3cobW9kZSwgMCwgMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc2V0U3VtbWl0QW5pbSgpOiB2b2lkIHtcbiAgICB0aGlzLnN1bW1pdFRpbWUgPSAwO1xuICAgIHRoaXMubGFzdEFuaW1Nb2RlID0gJ3N1bW1pdCc7XG4gICAgaWYgKHRoaXMuYWN0aXZlUm9vdCkge1xuICAgICAgdGhpcy5hY3RpdmVSb290LnBvc2l0aW9uLnkgPSB0aGlzLmlzQ3VzdG9tQXZhdGFyID8gMCA6IHRoaXMuYWN0aXZlUm9vdC5wb3NpdGlvbi55O1xuICAgICAgdGhpcy5hY3RpdmVSb290LnNjYWxlLnNldCgxLCAxLCAxKTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVCbG9iU2hhZG93KCdzdW1taXQnLCAwLCAwKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRIaXRGbGFzaChmbGFzaEFtb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKE1hdGguYWJzKGZsYXNoQW1vdW50IC0gdGhpcy5sYXN0Rmxhc2hBbW91bnQpIDwgMC4wMDEpIHJldHVybjtcbiAgICB0aGlzLmxhc3RGbGFzaEFtb3VudCA9IGZsYXNoQW1vdW50O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5hY3RpdmVGbGFzaEVudHJpZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGVudHJ5ID0gdGhpcy5hY3RpdmVGbGFzaEVudHJpZXNbaV07XG4gICAgICBpZiAoZW50cnkubWF0LmNvbG9yKSB7XG4gICAgICAgIGVudHJ5Lm1hdC5jb2xvci5jb3B5KGVudHJ5Lm9yaWdDb2xvcikubGVycCh0aGlzLl9oaXRDb2xvciwgZmxhc2hBbW91bnQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRCbGlua1Zpc2libGUodmlzaWJsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaXNCbGlua1Zpc2libGUgPSB2aXNpYmxlO1xuICAgIGlmICh0aGlzLmFjdGl2ZVJvb3QpIHtcbiAgICAgIHRoaXMuYWN0aXZlUm9vdC52aXNpYmxlID0gdmlzaWJsZTtcbiAgICB9XG4gICAgaWYgKHRoaXMudXNlQmxvYlNoYWRvdykge1xuICAgICAgdGhpcy5ibG9iU2hhZG93LnZpc2libGUgPSB2aXNpYmxlICYmIHRoaXMubGFzdEFuaW1Nb2RlICE9PSAnZmFsbGluZyc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCbG9iU2hhZG93KG1vZGU6IENsaW1iZXJBbmltTW9kZSwganVtcEhlaWdodDogbnVtYmVyLCBhaXJGYWN0b3I6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy51c2VCbG9iU2hhZG93IHx8ICF0aGlzLmlzQmxpbmtWaXNpYmxlIHx8IG1vZGUgPT09ICdmYWxsaW5nJykge1xuICAgICAgdGhpcy5ibG9iU2hhZG93LnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmJsb2JTaGFkb3cudmlzaWJsZSA9IHRydWU7XG5cbiAgICBpZiAobW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gRmxhdCBob3Jpem9udGFsIGNvbnRhY3Qgc2hhZG93IG9uIHN0YXJ0RGVjayAodG9wIGF0IHdvcmxkIHkgPSAwLjE3NSwgZ3JvdXAgYXQgeSA9IDAuMjApXG4gICAgICAvLyBTbGlnaHRseSBvZmZzZXQgdG93YXJkIC1YLCAtWiBhd2F5IGZyb20gdGhlIHN1biBhdCAoKzE0LCArMTgsICsyMilcbiAgICAgIHRoaXMuYmxvYlNoYWRvdy5yb3RhdGlvbi5zZXQoLU1hdGguUEkgKiAwLjUsIDAsIDApO1xuICAgICAgdGhpcy5ibG9iU2hhZG93LnBvc2l0aW9uLnNldCgtMC4xNCwgLTAuMDE4LCAtMC4xOCk7XG4gICAgICB0aGlzLmJsb2JTaGFkb3cuc2NhbGUuc2V0KDEuMTUsIDAuOTUsIDEpO1xuICAgICAgdGhpcy5ibG9iU2hhZG93TWF0Lm9wYWNpdHkgPSAwLjcyO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChtb2RlID09PSAnc3VtbWl0Jykge1xuICAgICAgLy8gRmxhdCBob3Jpem9udGFsIGNvbnRhY3Qgc2hhZG93IG9uIHN1bW1pdFRvcCBncmFzcyAodG9wIGF0IHdvcmxkIHkgPSA5MC40MjUsIGdyb3VwIGF0IHkgPSA5MC40MilcbiAgICAgIC8vIFN0YXlzIGFuY2hvcmVkIG9uIHRoZSBncm91bmQgd2hpbGUgY3VzdG9tUm9vdCBqdW1wcyB2ZXJ0aWNhbGx5OyBzaGlmdHMgJiBzb2Z0ZW5zIHdpdGgganVtcCBoZWlnaHRcbiAgICAgIGNvbnN0IHNjYWxlU2hyaW5rID0gMSAtIGFpckZhY3RvciAqIDAuMjQ7XG4gICAgICB0aGlzLmJsb2JTaGFkb3cucm90YXRpb24uc2V0KC1NYXRoLlBJICogMC41LCAwLCAwKTtcbiAgICAgIHRoaXMuYmxvYlNoYWRvdy5wb3NpdGlvbi5zZXQoXG4gICAgICAgIC0wLjEyIC0ganVtcEhlaWdodCAqIDAuMzUsXG4gICAgICAgIDAuMDE2LFxuICAgICAgICAtMC4xNiAtIGp1bXBIZWlnaHQgKiAwLjQ1LFxuICAgICAgKTtcbiAgICAgIHRoaXMuYmxvYlNoYWRvdy5zY2FsZS5zZXQoMS4xMiAqIHNjYWxlU2hyaW5rLCAwLjkyICogc2NhbGVTaHJpbmssIDEpO1xuICAgICAgdGhpcy5ibG9iU2hhZG93TWF0Lm9wYWNpdHkgPSAwLjcyICogKDEgLSBhaXJGYWN0b3IgKiAwLjM4KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDbGltYmluZyAvIEhpdCBtb2RlczogZmx1c2ggYWdhaW5zdCB0aGUgdmVydGljYWwgY2xpZmYgd2FsbCAod29ybGQgeiA9IDAuMCwgZ3JvdXAgYXQgeiA9IFBMQVlFUl9aKVxuICAgIC8vIFByb2plY3RlZCBkb3duLWxlZnQgYWxvbmcgdGhlIHN1biBkaXJlY3Rpb24gc28gaXQgcmVhZHMgYXMgYSBuYXR1cmFsIHNoYWRvdyBvbiB0aGUgcm9jayBmYWNlXG4gICAgY29uc3Qgd2FsbExvY2FsWiA9IENMSUZGX0NPTlNUQU5UUy5DTElGRl9aIC0gQ0xJRkZfQ09OU1RBTlRTLlBMQVlFUl9aICsgMC4wMjU7XG4gICAgdGhpcy5ibG9iU2hhZG93LnJvdGF0aW9uLnNldCgwLCAwLCAwKTtcbiAgICB0aGlzLmJsb2JTaGFkb3cucG9zaXRpb24uc2V0KC0wLjI2LCAwLjUyLCB3YWxsTG9jYWxaKTtcbiAgICB0aGlzLmJsb2JTaGFkb3cuc2NhbGUuc2V0KDAuOTIsIDEuNDgsIDEpO1xuICAgIHRoaXMuYmxvYlNoYWRvd01hdC5vcGFjaXR5ID0gMC41MjtcbiAgfVxuXG4gIHByaXZhdGUgc2V0VnJtQm9uZURlbHRhKGtleTogVnJtQm9uZUtleSwgcng6IG51bWJlciwgcnk6IG51bWJlciwgcno6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGIgPSB0aGlzLnZybUJvbmVzW2tleV07XG4gICAgaWYgKCFiKSByZXR1cm47XG4gICAgdGhpcy5fdG1wRXVsZXIuc2V0KHJ4LCByeSwgcnosICdYWVonKTtcbiAgICB0aGlzLl90bXBRdWF0LnNldEZyb21FdWxlcih0aGlzLl90bXBFdWxlcik7XG4gICAgYi5ub2RlLnF1YXRlcm5pb24uY29weShiLnJlc3RRdWF0KS5tdWx0aXBseSh0aGlzLl90bXBRdWF0KTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZVN1bW1pdEp1bXBTdGF0ZSgpOiB7XG4gICAganVtcEhlaWdodDogbnVtYmVyO1xuICAgIGFpckZhY3RvcjogbnVtYmVyO1xuICAgIGNyb3VjaEZhY3RvcjogbnVtYmVyO1xuICAgIHNxdWFzaFg6IG51bWJlcjtcbiAgICBzcXVhc2hZOiBudW1iZXI7XG4gICAgc3Bpblk6IG51bWJlcjtcbiAgfSB7XG4gICAgLy8gRW5lcmdldGljIHJlcGVhdGVkIGNlbGVicmF0b3J5IGp1bXBzIChlYWNoIGN5Y2xlIH4wLjgycylcbiAgICBjb25zdCBjeWNsZVJhdGUgPSAxLjIyO1xuICAgIGNvbnN0IHRvdGFsQ3ljbGVzID0gdGhpcy5zdW1taXRUaW1lICogY3ljbGVSYXRlO1xuICAgIGNvbnN0IGN5Y2xlSW5kZXggPSBNYXRoLmZsb29yKHRvdGFsQ3ljbGVzKTtcbiAgICBjb25zdCBwaGFzZSA9IHRvdGFsQ3ljbGVzIC0gY3ljbGVJbmRleDtcblxuICAgIGxldCBqdW1wSGVpZ2h0ID0gMDtcbiAgICBsZXQgYWlyRmFjdG9yID0gMDtcbiAgICBsZXQgY3JvdWNoRmFjdG9yID0gMDtcbiAgICBsZXQgc3F1YXNoWCA9IDE7XG4gICAgbGV0IHNxdWFzaFkgPSAxO1xuICAgIGxldCBzcGluWSA9IDA7XG5cbiAgICBpZiAocGhhc2UgPCAwLjE2KSB7XG4gICAgICAvLyBBbnRpY2lwYXRpb24gY3JvdWNoXG4gICAgICBjb25zdCB0ID0gcGhhc2UgLyAwLjE2O1xuICAgICAgY3JvdWNoRmFjdG9yID0gTWF0aC5zaW4odCAqIE1hdGguUEkpO1xuICAgICAgc3F1YXNoWCA9IDEgKyBjcm91Y2hGYWN0b3IgKiAwLjA4O1xuICAgICAgc3F1YXNoWSA9IDEgLSBjcm91Y2hGYWN0b3IgKiAwLjEwO1xuICAgIH0gZWxzZSBpZiAocGhhc2UgPCAwLjg0KSB7XG4gICAgICAvLyBKb3lmdWwgcGFyYWJvbGljIGxlYXAgaW50byB0aGUgYWlyIVxuICAgICAgY29uc3QgdCA9IChwaGFzZSAtIDAuMTYpIC8gMC42ODtcbiAgICAgIGNvbnN0IHBhcmFib2xhID0gNCAqIHQgKiAoMSAtIHQpOyAvLyAwIC0+IDEgLT4gMFxuICAgICAganVtcEhlaWdodCA9IHBhcmFib2xhICogMC44NTtcbiAgICAgIGFpckZhY3RvciA9IHBhcmFib2xhO1xuICAgICAgLy8gU3VidGxlIHZlcnRpY2FsIHN0cmV0Y2ggbmVhciB0YWtlb2ZmL2xhbmRpbmcsIGZ1bGwgc3RhciBwb3NlIGF0IGFwZXhcbiAgICAgIGNvbnN0IHN0cmV0Y2ggPSBNYXRoLnNpbih0ICogTWF0aC5QSSkgKiAwLjA2O1xuICAgICAgc3F1YXNoWCA9IDEgLSBzdHJldGNoICogMC42O1xuICAgICAgc3F1YXNoWSA9IDEgKyBzdHJldGNoO1xuICAgICAgLy8gRXZlcnkgMm5kIGp1bXA6IGpveWZ1bCAzNjAtZGVncmVlIGNlbGVicmF0b3J5IHNwaW4hXG4gICAgICBpZiAoY3ljbGVJbmRleCAlIDIgPT09IDEpIHtcbiAgICAgICAgY29uc3Qgc21vb3RoVCA9IHQgKiB0ICogKDMgLSAyICogdCk7XG4gICAgICAgIHNwaW5ZID0gc21vb3RoVCAqIE1hdGguUEkgKiAyO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTb2Z0IGhhcHB5IGxhbmRpbmcgYm91bmNlXG4gICAgICBjb25zdCB0ID0gKHBoYXNlIC0gMC44NCkgLyAwLjE2O1xuICAgICAgY29uc3QgaW1wYWN0ID0gTWF0aC5zaW4odCAqIE1hdGguUEkpO1xuICAgICAgY3JvdWNoRmFjdG9yID0gaW1wYWN0ICogMC43NTtcbiAgICAgIHNxdWFzaFggPSAxICsgaW1wYWN0ICogMC4wOTtcbiAgICAgIHNxdWFzaFkgPSAxIC0gaW1wYWN0ICogMC4xMDtcbiAgICB9XG5cbiAgICBjb25zdCBzdCA9IHRoaXMuX3N1bW1pdFN0YXRlO1xuICAgIHN0Lmp1bXBIZWlnaHQgPSBqdW1wSGVpZ2h0O1xuICAgIHN0LmFpckZhY3RvciA9IGFpckZhY3RvcjtcbiAgICBzdC5jcm91Y2hGYWN0b3IgPSBjcm91Y2hGYWN0b3I7XG4gICAgc3Quc3F1YXNoWCA9IHNxdWFzaFg7XG4gICAgc3Quc3F1YXNoWSA9IHNxdWFzaFk7XG4gICAgc3Quc3BpblkgPSBzcGluWTtcbiAgICByZXR1cm4gc3Q7XG4gIH1cblxuICBwcml2YXRlIHNvbHZlVHdvQm9uZUFybUlLKFxuICAgIHVwcGVyTm9kZTogVEhSRUUuT2JqZWN0M0QsXG4gICAgdXBwZXJSZXN0UXVhdDogVEhSRUUuUXVhdGVybmlvbixcbiAgICBsb3dlck5vZGU6IFRIUkVFLk9iamVjdDNELFxuICAgIGxvd2VyUmVzdFF1YXQ6IFRIUkVFLlF1YXRlcm5pb24sXG4gICAgZW5kTm9kZTogVEhSRUUuT2JqZWN0M0QgfCBudWxsLFxuICAgIHRhcmdldFdvcmxkOiBUSFJFRS5WZWN0b3IzLFxuICAgIHBvbGVXb3JsZERpcjogVEhSRUUuVmVjdG9yMyxcbiAgICBvdXRIYW5kV29ybGQ6IFRIUkVFLlZlY3RvcjMsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHBhcmVudCA9IHVwcGVyTm9kZS5wYXJlbnQ7XG4gICAgaWYgKCFwYXJlbnQpIHJldHVybjtcblxuICAgIC8vIFJlc2V0IGFybSB0byByZXN0IHBvc2Ugc28gd2UgbWVhc3VyZSBleGFjdCByZXN0IGJvbmUgbGVuZ3RocyAmIGRpcmVjdGlvbnMgaW4gY3VycmVudCB3b3JsZCBzcGFjZVxuICAgIHVwcGVyTm9kZS5xdWF0ZXJuaW9uLmNvcHkodXBwZXJSZXN0UXVhdCk7XG4gICAgbG93ZXJOb2RlLnF1YXRlcm5pb24uY29weShsb3dlclJlc3RRdWF0KTtcbiAgICB1cHBlck5vZGUudXBkYXRlTWF0cml4V29ybGQodHJ1ZSk7XG5cbiAgICB1cHBlck5vZGUuZ2V0V29ybGRQb3NpdGlvbih0aGlzLl9pa1MpO1xuICAgIGxvd2VyTm9kZS5nZXRXb3JsZFBvc2l0aW9uKHRoaXMuX2lrRSk7XG5cbiAgICBjb25zdCBMMSA9IHRoaXMuX2lrUy5kaXN0YW5jZVRvKHRoaXMuX2lrRSk7XG4gICAgaWYgKEwxIDwgMC4wMSkgcmV0dXJuO1xuXG4gICAgdGhpcy5faWtVUmVzdC5zdWJWZWN0b3JzKHRoaXMuX2lrRSwgdGhpcy5faWtTKS5tdWx0aXBseVNjYWxhcigxIC8gTDEpO1xuXG4gICAgaWYgKGVuZE5vZGUpIHtcbiAgICAgIGVuZE5vZGUuZ2V0V29ybGRQb3NpdGlvbih0aGlzLl9pa0gpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLl9pa0guY29weSh0aGlzLl9pa0UpLmFkZFNjYWxlZFZlY3Rvcih0aGlzLl9pa1VSZXN0LCBMMSAqIDAuOTIpO1xuICAgIH1cblxuICAgIGNvbnN0IEwyID0gdGhpcy5faWtFLmRpc3RhbmNlVG8odGhpcy5faWtIKTtcbiAgICBpZiAoTDIgPCAwLjAxKSByZXR1cm47XG5cbiAgICB0aGlzLl9pa1ZSZXN0LnN1YlZlY3RvcnModGhpcy5faWtILCB0aGlzLl9pa0UpLm11bHRpcGx5U2NhbGFyKDEgLyBMMik7XG5cbiAgICAvLyBDbGFtcCB0YXJnZXQgZGlzdGFuY2UgY2xlYW5seSBpbnNpZGUgcmVhY2hhYmxlIGVudmVsb3BlXG4gICAgdGhpcy5faWtUb1RhcmdldC5zdWJWZWN0b3JzKHRhcmdldFdvcmxkLCB0aGlzLl9pa1MpO1xuICAgIGNvbnN0IHJhd0Rpc3QgPSB0aGlzLl9pa1RvVGFyZ2V0Lmxlbmd0aCgpO1xuICAgIGNvbnN0IG1pbkRpc3QgPSBNYXRoLmFicyhMMSAtIEwyKSArIDAuMDM7XG4gICAgY29uc3QgbWF4RGlzdCA9IChMMSArIEwyKSAqIDAuOTg1O1xuICAgIGNvbnN0IGRpc3QgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAocmF3RGlzdCwgbWluRGlzdCwgbWF4RGlzdCk7XG5cbiAgICBpZiAocmF3RGlzdCA+IDFlLTUpIHtcbiAgICAgIHRoaXMuX2lrRGlyLmNvcHkodGhpcy5faWtUb1RhcmdldCkubXVsdGlwbHlTY2FsYXIoMSAvIHJhd0Rpc3QpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLl9pa0Rpci5jb3B5KHRoaXMuX2lrVVJlc3QpO1xuICAgIH1cblxuICAgIC8vIExhdyBvZiBjb3NpbmVzIGZvciBzaG91bGRlciBhbmdsZVxuICAgIGNvbnN0IGNvc0EgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoXG4gICAgICAoTDEgKiBMMSArIGRpc3QgKiBkaXN0IC0gTDIgKiBMMikgLyAoMiAqIEwxICogZGlzdCksXG4gICAgICAtMSxcbiAgICAgIDEsXG4gICAgKTtcbiAgICBjb25zdCBzaW5BID0gTWF0aC5zcXJ0KE1hdGgubWF4KDAsIDEgLSBjb3NBICogY29zQSkpO1xuXG4gICAgLy8gUHJvamVjdCBlbGJvdyBwb2xlIGRpcmVjdGlvbiBwZXJwZW5kaWN1bGFyIHRvIHNob3VsZGVyLT50YXJnZXQgdmVjdG9yXG4gICAgdGhpcy5faWtCZW5kLmNvcHkocG9sZVdvcmxkRGlyKS5hZGRTY2FsZWRWZWN0b3IodGhpcy5faWtEaXIsIC1wb2xlV29ybGREaXIuZG90KHRoaXMuX2lrRGlyKSk7XG4gICAgaWYgKHRoaXMuX2lrQmVuZC5sZW5ndGhTcSgpIDwgMWUtNSkge1xuICAgICAgdGhpcy5faWtCZW5kLnNldCgwLCAtMSwgMCkuYWRkU2NhbGVkVmVjdG9yKHRoaXMuX2lrRGlyLCB0aGlzLl9pa0Rpci55KTtcbiAgICAgIGlmICh0aGlzLl9pa0JlbmQubGVuZ3RoU3EoKSA8IDFlLTUpIHtcbiAgICAgICAgdGhpcy5faWtCZW5kLnNldCgwLCAwLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5faWtCZW5kLm5vcm1hbGl6ZSgpO1xuXG4gICAgLy8gRGVzaXJlZCB1cHBlciBhcm0gZGlyZWN0aW9uICYgZWxib3cvaGFuZCBwb3NpdGlvbnMgaW4gd29ybGQgc3BhY2VcbiAgICB0aGlzLl9pa1VEZXNcbiAgICAgIC5jb3B5KHRoaXMuX2lrRGlyKVxuICAgICAgLm11bHRpcGx5U2NhbGFyKGNvc0EpXG4gICAgICAuYWRkU2NhbGVkVmVjdG9yKHRoaXMuX2lrQmVuZCwgc2luQSlcbiAgICAgIC5ub3JtYWxpemUoKTtcbiAgICB0aGlzLl9pa0VUYXJnZXQuY29weSh0aGlzLl9pa1MpLmFkZFNjYWxlZFZlY3Rvcih0aGlzLl9pa1VEZXMsIEwxKTtcbiAgICB0aGlzLl9pa0hUYXJnZXQuY29weSh0aGlzLl9pa1MpLmFkZFNjYWxlZFZlY3Rvcih0aGlzLl9pa0RpciwgZGlzdCk7XG4gICAgdGhpcy5faWtWRGVzLnN1YlZlY3RvcnModGhpcy5faWtIVGFyZ2V0LCB0aGlzLl9pa0VUYXJnZXQpLm5vcm1hbGl6ZSgpO1xuXG4gICAgLy8gUm90YXRlIHVwcGVyIGFybSB0byBhbGlnbiB1UmVzdCAtPiB1RGVzaXJlZFxuICAgIHBhcmVudC5nZXRXb3JsZFF1YXRlcm5pb24odGhpcy5faWtRUGFyZW50KTtcbiAgICB0aGlzLl9pa1FQYXJlbnRJbnYuY29weSh0aGlzLl9pa1FQYXJlbnQpLmludmVydCgpO1xuICAgIHVwcGVyTm9kZS5nZXRXb3JsZFF1YXRlcm5pb24odGhpcy5faWtRVXBwZXJSZXN0KTtcblxuICAgIHRoaXMuX2lrUVN3aW5nLnNldEZyb21Vbml0VmVjdG9ycyh0aGlzLl9pa1VSZXN0LCB0aGlzLl9pa1VEZXMpO1xuICAgIHRoaXMuX2lrUVVwcGVyVGFyZ2V0LmNvcHkodGhpcy5faWtRU3dpbmcpLm11bHRpcGx5KHRoaXMuX2lrUVVwcGVyUmVzdCk7XG4gICAgdXBwZXJOb2RlLnF1YXRlcm5pb24uY29weSh0aGlzLl9pa1FQYXJlbnRJbnYpLm11bHRpcGx5KHRoaXMuX2lrUVVwcGVyVGFyZ2V0KTtcbiAgICB1cHBlck5vZGUudXBkYXRlTWF0cml4V29ybGQodHJ1ZSk7XG5cbiAgICAvLyBSb3RhdGUgbG93ZXIgYXJtIHRvIGFsaWduIGN1cnJlbnQgZm9yZWFybSBkaXJlY3Rpb24gLT4gdkRlc2lyZWRcbiAgICBsb3dlck5vZGUuZ2V0V29ybGRQb3NpdGlvbih0aGlzLl9pa0VDdXJyKTtcbiAgICBpZiAoZW5kTm9kZSkge1xuICAgICAgZW5kTm9kZS5nZXRXb3JsZFBvc2l0aW9uKHRoaXMuX2lrSEN1cnIpO1xuICAgICAgdGhpcy5faWtWQ3Vyci5zdWJWZWN0b3JzKHRoaXMuX2lrSEN1cnIsIHRoaXMuX2lrRUN1cnIpLm5vcm1hbGl6ZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLl9pa1ZDdXJyLmNvcHkodGhpcy5faWtWUmVzdCkuYXBwbHlRdWF0ZXJuaW9uKHRoaXMuX2lrUVN3aW5nKS5ub3JtYWxpemUoKTtcbiAgICB9XG5cbiAgICBsb3dlck5vZGUuZ2V0V29ybGRRdWF0ZXJuaW9uKHRoaXMuX2lrUUxvd2VyQ3Vycik7XG4gICAgdGhpcy5faWtRU3dpbmcuc2V0RnJvbVVuaXRWZWN0b3JzKHRoaXMuX2lrVkN1cnIsIHRoaXMuX2lrVkRlcyk7XG4gICAgdGhpcy5faWtRTG93ZXJUYXJnZXQuY29weSh0aGlzLl9pa1FTd2luZykubXVsdGlwbHkodGhpcy5faWtRTG93ZXJDdXJyKTtcblxuICAgIHRoaXMuX2lrUVVwcGVyVGFyZ2V0SW52LmNvcHkodGhpcy5faWtRVXBwZXJUYXJnZXQpLmludmVydCgpO1xuICAgIGxvd2VyTm9kZS5xdWF0ZXJuaW9uLmNvcHkodGhpcy5faWtRVXBwZXJUYXJnZXRJbnYpLm11bHRpcGx5KHRoaXMuX2lrUUxvd2VyVGFyZ2V0KTtcbiAgICBsb3dlck5vZGUudXBkYXRlTWF0cml4V29ybGQodHJ1ZSk7XG5cbiAgICBpZiAoZW5kTm9kZSkge1xuICAgICAgZW5kTm9kZS5nZXRXb3JsZFBvc2l0aW9uKG91dEhhbmRXb3JsZCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIG91dEhhbmRXb3JsZC5jb3B5KHRoaXMuX2lrSFRhcmdldCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlSGFuZEN5Y2xlVGFyZ2V0KFxuICAgIHNpZGU6ICdsZWZ0JyB8ICdyaWdodCcsXG4gICAgcGhhc2VPZmZzZXQ6IG51bWJlcixcbiAgICBzaG91bGRlcldvcmxkOiBUSFJFRS5WZWN0b3IzLFxuICAgIGFybVJlYWNoOiBudW1iZXIsXG4gICAgdng6IG51bWJlcixcbiAgICBvdXRUYXJnZXQ6IFRIUkVFLlZlY3RvcjMsXG4gICk6IHsgcGxhbnRlZDogYm9vbGVhbjsgZ3JpcDogbnVtYmVyIH0ge1xuICAgIGNvbnN0IFRXT19QSSA9IE1hdGguUEkgKiAyO1xuICAgIGNvbnN0IHJhdyA9IHRoaXMuY2xpbWJQaGFzZSArIHBoYXNlT2Zmc2V0O1xuICAgIGNvbnN0IHQgPSAoKHJhdyAlIFRXT19QSSkgKyBUV09fUEkpICUgVFdPX1BJO1xuXG4gICAgY29uc3Qgc2lkZVNpZ24gPSBzaWRlID09PSAnbGVmdCcgPyAtMSA6IDE7XG4gICAgY29uc3QgcmVhY2hCbGVuZCA9IHRoaXMucmVhY2hBY3Rpdml0eUJsZW5kO1xuXG4gICAgbGV0IHBsYW50ZWQ6IGJvb2xlYW47XG4gICAgbGV0IGhlaWdodEZhY3RvcjogbnVtYmVyOyAvLyAwID0gbG93IHB1bGwgZmluaXNoLCAxID0gaGlnaCBncmFiIHJlYWNoXG4gICAgbGV0IGxpZnRaOiBudW1iZXI7XG4gICAgbGV0IG91dHdhcmRBcmM6IG51bWJlcjtcbiAgICBsZXQgZ3JpcDogbnVtYmVyO1xuXG4gICAgaWYgKHQgPCBNYXRoLlBJKSB7XG4gICAgICAvLyBQbGFudGVkICYgUHVsbGluZyBvbiB0aGUgY2xpZmYgcm9jayFcbiAgICAgIC8vIEhhbmQgc3RhcnRzIGhpZ2ggb24gYSByb2NrIGhvbGQgYW5kIHB1bGxzIHN0ZWFkaWx5IGRvd253YXJkIHJlbGF0aXZlIHRvIHRoZSByaXNpbmcgYm9keS5cbiAgICAgIGNvbnN0IHUgPSB0IC8gTWF0aC5QSTtcbiAgICAgIHBsYW50ZWQgPSB0cnVlO1xuICAgICAgaGVpZ2h0RmFjdG9yID0gMSAtIHU7XG4gICAgICBsaWZ0WiA9IDA7XG4gICAgICBvdXR3YXJkQXJjID0gMDtcbiAgICAgIGdyaXAgPSAxLjA7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFJlbGVhc2luZyAmIFJlYWNoaW5nIHVwIHRvIHRoZSBuZXh0IHJvY2sgaG9sZCFcbiAgICAgIGNvbnN0IHUgPSAodCAtIE1hdGguUEkpIC8gTWF0aC5QSTtcbiAgICAgIGNvbnN0IHNtb290aFUgPSB1ICogdSAqICgzIC0gMiAqIHUpO1xuICAgICAgY29uc3QgYXJjID0gTWF0aC5zaW4odSAqIE1hdGguUEkpO1xuICAgICAgcGxhbnRlZCA9IGZhbHNlO1xuICAgICAgaGVpZ2h0RmFjdG9yID0gc21vb3RoVTtcbiAgICAgIGxpZnRaID0gYXJjICogMC4xMTUgKiByZWFjaEJsZW5kO1xuICAgICAgb3V0d2FyZEFyYyA9IGFyYyAqIDAuMDU1ICogcmVhY2hCbGVuZDtcbiAgICAgIGdyaXAgPSAxLjAgLSBhcmMgKiAwLjg1ICogcmVhY2hCbGVuZDtcbiAgICB9XG5cbiAgICAvLyBJZGVhbCBoYW5kIHBvc2l0aW9uIG9uIHRoZSBjbGlmZiBmYWNlIHJlbGF0aXZlIHRvIHRoZSBzaG91bGRlclxuICAgIGNvbnN0IGxhdGVyYWxMZWFkID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKHZ4ICogMC4wMjUsIC0wLjEwLCAwLjEwKTtcbiAgICBjb25zdCBoaWdoT2Zmc2V0ID0gTWF0aC5taW4oMC4zNywgYXJtUmVhY2ggKiAwLjY4KTtcbiAgICBjb25zdCBsb3dPZmZzZXQgPSAtTWF0aC5taW4oMC4wNSwgYXJtUmVhY2ggKiAwLjA5KTtcbiAgICBjb25zdCBiYXNlU3ByZWFkID0gc2lkZVNpZ24gKiAoMC4xMSArIG91dHdhcmRBcmMpO1xuXG4gICAgY29uc3QgaWRlYWxYID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKFxuICAgICAgc2hvdWxkZXJXb3JsZC54ICsgYmFzZVNwcmVhZCArIGxhdGVyYWxMZWFkLFxuICAgICAgLUNMSUZGX0NPTlNUQU5UUy5IQUxGX1BMQVlfV0lEVEggLSAwLjE1LFxuICAgICAgQ0xJRkZfQ09OU1RBTlRTLkhBTEZfUExBWV9XSURUSCArIDAuMTUsXG4gICAgKTtcbiAgICBjb25zdCBpZGVhbFkgPSBzaG91bGRlcldvcmxkLnkgKyBUSFJFRS5NYXRoVXRpbHMubGVycChsb3dPZmZzZXQsIGhpZ2hPZmZzZXQsIGhlaWdodEZhY3Rvcik7XG4gICAgbGV0IHRhcmdldFggPSBpZGVhbFg7XG4gICAgbGV0IHRhcmdldFkgPSBpZGVhbFk7XG4gICAgbGV0IHN1cmZhY2VaID0gQ0xJRkZfQ09OU1RBTlRTLkNMSUZGX1ogKyAwLjA1NTtcblxuICAgIC8vIEdlbnRseSBzbmFwIHRvd2FyZCBhbiBhY3R1YWwgM0QgY2xpbWJpbmcgaG9sZCBvbiB0aGUgY2xpZmYgd2FsbCBpZiBvbmUgaXMgd2l0aGluIGVhc3kgcmVhY2hcbiAgICBpZiAodGhpcy5ob2xkTG9va3VwICYmIHRoaXMuaG9sZExvb2t1cChpZGVhbFgsIGlkZWFsWSwgMC4zNiwgdGhpcy5faWtIb2xkUG9zKSkge1xuICAgICAgY29uc3Qgc25hcFdlaWdodCA9IHBsYW50ZWQgPyAwLjYyIDogMC4zNTtcbiAgICAgIHRhcmdldFggPSBUSFJFRS5NYXRoVXRpbHMubGVycChpZGVhbFgsIHRoaXMuX2lrSG9sZFBvcy54LCBzbmFwV2VpZ2h0KTtcbiAgICAgIHRhcmdldFkgPSBUSFJFRS5NYXRoVXRpbHMubGVycChpZGVhbFksIHRoaXMuX2lrSG9sZFBvcy55LCBzbmFwV2VpZ2h0KTtcbiAgICAgIHN1cmZhY2VaID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAoc3VyZmFjZVosIHRoaXMuX2lrSG9sZFBvcy56LCBzbmFwV2VpZ2h0KTtcbiAgICB9XG5cbiAgICBvdXRUYXJnZXQuc2V0KHRhcmdldFgsIHRhcmdldFksIHN1cmZhY2VaICsgbGlmdFopO1xuICAgIHJldHVybiB7IHBsYW50ZWQsIGdyaXAgfTtcbiAgfVxuXG4gIHByaXZhdGUgb3JpZW50VnJtSGFuZFRvQ2xpZmYoc2lkZTogJ2xlZnQnIHwgJ3JpZ2h0JywgZ3JpcDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaGFuZEJvbmUgPSB0aGlzLnZybUJvbmVzW3NpZGUgPT09ICdsZWZ0JyA/ICdsZWZ0SGFuZCcgOiAncmlnaHRIYW5kJ107XG4gICAgY29uc3QgYmFzaXMgPSBzaWRlID09PSAnbGVmdCcgPyB0aGlzLnZybUhhbmRCYXNpcy5sZWZ0IDogdGhpcy52cm1IYW5kQmFzaXMucmlnaHQ7XG4gICAgaWYgKCFoYW5kQm9uZSB8fCAhYmFzaXMgfHwgIWhhbmRCb25lLm5vZGUucGFyZW50KSByZXR1cm47XG5cbiAgICAvLyBEZXNpcmVkIHdvcmxkLXNwYWNlIGhhbmQgb3JpZW50YXRpb246XG4gICAgLy8gLSBGaW5nZXJzIHBvaW50IFVQIGFsb25nIHRoZSBjbGlmZiBmYWNlIGFuZCBzbGlnaHRseSBpbndhcmQvaW50byB0aGUgcm9ja1xuICAgIC8vIC0gUGFsbSBwcmVzc2VzIGZsYXQgYWdhaW5zdCB0aGUgY2xpZmYgKC1aKSwgaG9va2luZyBzbGlnaHRseSBkb3dud2FyZCBvdmVyIHRoZSBob2xkIHdoZW4gZ3JpcHBpbmdcbiAgICBjb25zdCBpbndhcmRYID0gc2lkZSA9PT0gJ2xlZnQnID8gMC4xNiA6IC0wLjE2O1xuICAgIGNvbnN0IGhvb2taID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAoLTAuMTQsIC0wLjM0LCBncmlwKTtcbiAgICB0aGlzLl9oYW5kRldvcmxkLnNldChpbndhcmRYLCAwLjk0LCBob29rWikubm9ybWFsaXplKCk7XG4gICAgdGhpcy5faGFuZFBXb3JsZC5zZXQoMCwgVEhSRUUuTWF0aFV0aWxzLmxlcnAoLTAuMDgsIC0wLjI2LCBncmlwKSwgLTAuOTYpLm5vcm1hbGl6ZSgpO1xuICAgIC8vIEdyYW0tU2NobWlkdCBvcnRob2dvbmFsaXplIHBhbG0gYWdhaW5zdCBmaW5nZXJzXG4gICAgdGhpcy5faGFuZFBXb3JsZC5hZGRTY2FsZWRWZWN0b3IodGhpcy5faGFuZEZXb3JsZCwgLXRoaXMuX2hhbmRQV29ybGQuZG90KHRoaXMuX2hhbmRGV29ybGQpKS5ub3JtYWxpemUoKTtcbiAgICB0aGlzLl9oYW5kU1dvcmxkLmNyb3NzVmVjdG9ycyh0aGlzLl9oYW5kRldvcmxkLCB0aGlzLl9oYW5kUFdvcmxkKS5ub3JtYWxpemUoKTtcblxuICAgIHRoaXMuX2hhbmRNYXRMLm1ha2VCYXNpcyhiYXNpcy5maW5nZXJEaXIsIGJhc2lzLnBhbG1EaXIsIGJhc2lzLnNpZGVEaXIpLnRyYW5zcG9zZSgpO1xuICAgIHRoaXMuX2hhbmRNYXRXLm1ha2VCYXNpcyh0aGlzLl9oYW5kRldvcmxkLCB0aGlzLl9oYW5kUFdvcmxkLCB0aGlzLl9oYW5kU1dvcmxkKTtcbiAgICB0aGlzLl9oYW5kTWF0Ui5tdWx0aXBseU1hdHJpY2VzKHRoaXMuX2hhbmRNYXRXLCB0aGlzLl9oYW5kTWF0TCk7XG4gICAgdGhpcy5faGFuZFFUYXJnZXQuc2V0RnJvbVJvdGF0aW9uTWF0cml4KHRoaXMuX2hhbmRNYXRSKTtcblxuICAgIGhhbmRCb25lLm5vZGUucGFyZW50LmdldFdvcmxkUXVhdGVybmlvbih0aGlzLl9oYW5kUVBhcmVudEludikuaW52ZXJ0KCk7XG4gICAgaGFuZEJvbmUubm9kZS5xdWF0ZXJuaW9uLmNvcHkodGhpcy5faGFuZFFQYXJlbnRJbnYpLm11bHRpcGx5KHRoaXMuX2hhbmRRVGFyZ2V0KTtcbiAgICBoYW5kQm9uZS5ub2RlLnVwZGF0ZU1hdHJpeFdvcmxkKHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseVZybUZpbmdlckN1cmwobGVmdEdyaXA6IG51bWJlciwgcmlnaHRHcmlwOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy52cm1GaW5nZXJzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIC8vIFNlZ21lbnQgY3VybCBhbmdsZXMgKHJhZGlhbnMpOiBwcm94aW1hbCwgaW50ZXJtZWRpYXRlLCBkaXN0YWxcbiAgICAvLyBBdCBncmlwID0gMS4wOiB0aWdodCBjbGltYmluZyBjcmltcC9ob29rIGFyb3VuZCByb2NrIGVkZ2VcbiAgICAvLyBBdCBncmlwID0gMC4wOiByZWxheGVkIG9wZW4gaGFuZCByZWFjaGluZyBmb3IgdGhlIG5leHQgaG9sZFxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy52cm1GaW5nZXJzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBmID0gdGhpcy52cm1GaW5nZXJzW2ldO1xuICAgICAgY29uc3QgZ3JpcCA9IGYuc2lkZSA9PT0gJ2xlZnQnID8gbGVmdEdyaXAgOiByaWdodEdyaXA7XG4gICAgICBsZXQgYW5nbGU6IG51bWJlcjtcbiAgICAgIGlmIChmLmlzVGh1bWIpIHtcbiAgICAgICAgY29uc3QgYmFzZSA9IGYuc2VnbWVudCA9PT0gMCA/IDAuNDIgOiBmLnNlZ21lbnQgPT09IDEgPyAwLjUyIDogMC40NTtcbiAgICAgICAgYW5nbGUgPSBUSFJFRS5NYXRoVXRpbHMubGVycCgwLjA4LCBiYXNlLCBncmlwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IG9wZW5BbmdsZSA9IGYuc2VnbWVudCA9PT0gMCA/IDAuMTIgOiBmLnNlZ21lbnQgPT09IDEgPyAwLjE2IDogMC4xMDtcbiAgICAgICAgY29uc3QgZ3JpcEFuZ2xlID0gZi5zZWdtZW50ID09PSAwID8gMC42OCA6IGYuc2VnbWVudCA9PT0gMSA/IDAuOTIgOiAwLjcyO1xuICAgICAgICBhbmdsZSA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKG9wZW5BbmdsZSwgZ3JpcEFuZ2xlLCBncmlwKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuX2ZpbmdlclEuc2V0RnJvbUF4aXNBbmdsZShmLmxvY2FsQ3VybEF4aXMsIGFuZ2xlKTtcbiAgICAgIGYubm9kZS5xdWF0ZXJuaW9uLmNvcHkoZi5yZXN0UXVhdCkubXVsdGlwbHkodGhpcy5fZmluZ2VyUSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZXNldFZybUhhbmRzQW5kRmluZ2VycygpOiB2b2lkIHtcbiAgICBjb25zdCBsaCA9IHRoaXMudnJtQm9uZXMubGVmdEhhbmQ7XG4gICAgaWYgKGxoKSBsaC5ub2RlLnF1YXRlcm5pb24uY29weShsaC5yZXN0UXVhdCk7XG4gICAgY29uc3QgcmggPSB0aGlzLnZybUJvbmVzLnJpZ2h0SGFuZDtcbiAgICBpZiAocmgpIHJoLm5vZGUucXVhdGVybmlvbi5jb3B5KHJoLnJlc3RRdWF0KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMudnJtRmluZ2Vycy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgZiA9IHRoaXMudnJtRmluZ2Vyc1tpXTtcbiAgICAgIGYubm9kZS5xdWF0ZXJuaW9uLmNvcHkoZi5yZXN0UXVhdCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZUFuaW0oXG4gICAgbW9kZTogQ2xpbWJlckFuaW1Nb2RlLFxuICAgIGR0OiBudW1iZXIsXG4gICAgZWxhcHNlZDogbnVtYmVyLFxuICAgIG1vdmVTcGVlZDogbnVtYmVyLFxuICAgIHZ4OiBudW1iZXIsXG4gICAgZG9kZ2VEaXI6IG51bWJlcixcbiAgICBpc092ZXJoZWFkQ2FtZXJhID0gZmFsc2UsXG4gICAgc25hcEhlYWRUaWx0ID0gZmFsc2UsXG4gICk6IGJvb2xlYW4ge1xuICAgIGxldCBzdGVwcGVkID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0QW5pbU1vZGUgPSBtb2RlO1xuXG4gICAgdGhpcy5jb250YWN0UHVmZnMudXBkYXRlKGR0KTtcblxuICAgIGNvbnN0IHRhcmdldExvb2tVcCA9IG1vZGUgPT09ICdjbGltYmluZycgJiYgaXNPdmVyaGVhZENhbWVyYSA/IDEgOiAwO1xuICAgIGlmIChzbmFwSGVhZFRpbHQgfHwgbW9kZSA9PT0gJ3RpdGxlJyB8fCBtb2RlID09PSAnc3VtbWl0JyB8fCBtb2RlID09PSAnZmFsbGluZycpIHtcbiAgICAgIHRoaXMub3ZlcmhlYWRMb29rQmxlbmQgPSB0YXJnZXRMb29rVXA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMub3ZlcmhlYWRMb29rQmxlbmQgPSBUSFJFRS5NYXRoVXRpbHMubGVycChcbiAgICAgICAgdGhpcy5vdmVyaGVhZExvb2tCbGVuZCxcbiAgICAgICAgdGFyZ2V0TG9va1VwLFxuICAgICAgICBNYXRoLm1pbigxLCBkdCAqIDEyKSxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgY29uc3QgaXNBY3RpdmVseU1vdmluZyA9IG1vZGUgPT09ICdjbGltYmluZycgJiYgbW92ZVNwZWVkID4gMC4xNTtcbiAgICBjb25zdCB0YXJnZXRSZWFjaEJsZW5kID0gaXNBY3RpdmVseU1vdmluZyA/IDEgOiAwO1xuICAgIHRoaXMucmVhY2hBY3Rpdml0eUJsZW5kID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAoXG4gICAgICB0aGlzLnJlYWNoQWN0aXZpdHlCbGVuZCxcbiAgICAgIHRhcmdldFJlYWNoQmxlbmQsXG4gICAgICBNYXRoLm1pbigxLCBkdCAqIDEwKSxcbiAgICApO1xuXG4gICAgaWYgKG1vZGUgPT09ICdjbGltYmluZycpIHtcbiAgICAgIGNvbnN0IHByZXZIYWxmID0gTWF0aC5mbG9vcih0aGlzLmNsaW1iUGhhc2UgLyBNYXRoLlBJKTtcbiAgICAgIGNvbnN0IHBoYXNlVmVsID0gaXNBY3RpdmVseU1vdmluZyA/IDIuNCArIG1vdmVTcGVlZCAqIDEuNDUgOiAwO1xuICAgICAgdGhpcy5jbGltYlBoYXNlICs9IHBoYXNlVmVsICogZHQ7XG4gICAgICBjb25zdCBuZXh0SGFsZiA9IE1hdGguZmxvb3IodGhpcy5jbGltYlBoYXNlIC8gTWF0aC5QSSk7XG4gICAgICBpZiAobmV4dEhhbGYgPiBwcmV2SGFsZiAmJiBtb3ZlU3BlZWQgPiAwLjI1KSB7XG4gICAgICAgIHN0ZXBwZWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChtb2RlID09PSAnc3VtbWl0Jykge1xuICAgICAgdGhpcy5zdW1taXRUaW1lICs9IGR0O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1bW1pdFRpbWUgPSAwO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlUm9vdCkge1xuICAgICAgICB0aGlzLmFjdGl2ZVJvb3Quc2NhbGUuc2V0KDEsIDEsIDEpO1xuICAgICAgICBpZiAodGhpcy5pc0N1c3RvbUF2YXRhcikge1xuICAgICAgICAgIHRoaXMuYWN0aXZlUm9vdC5wb3NpdGlvbi55ID0gMDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLmlzQ3VzdG9tQXZhdGFyKSB7XG4gICAgICB0aGlzLnVwZGF0ZUN1c3RvbUF2YXRhckFuaW0obW9kZSwgZHQsIGVsYXBzZWQsIG1vdmVTcGVlZCwgdngsIGRvZGdlRGlyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51cGRhdGVEZWZhdWx0UmlnQW5pbShtb2RlLCBkdCwgZWxhcHNlZCwgbW92ZVNwZWVkLCB2eCwgZG9kZ2VEaXIpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnVzZUJsb2JTaGFkb3cpIHtcbiAgICAgIGNvbnN0IGpoID0gbW9kZSA9PT0gJ3N1bW1pdCcgPyB0aGlzLl9zdW1taXRTdGF0ZS5qdW1wSGVpZ2h0IDogMDtcbiAgICAgIGNvbnN0IGFmID0gbW9kZSA9PT0gJ3N1bW1pdCcgPyB0aGlzLl9zdW1taXRTdGF0ZS5haXJGYWN0b3IgOiAwO1xuICAgICAgdGhpcy51cGRhdGVCbG9iU2hhZG93KG1vZGUsIGpoLCBhZik7XG4gICAgfVxuXG4gICAgcmV0dXJuIHN0ZXBwZWQ7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZURlZmF1bHRSaWdBbmltKFxuICAgIG1vZGU6IENsaW1iZXJBbmltTW9kZSxcbiAgICBkdDogbnVtYmVyLFxuICAgIGVsYXBzZWQ6IG51bWJlcixcbiAgICBtb3ZlU3BlZWQ6IG51bWJlcixcbiAgICB2eDogbnVtYmVyLFxuICAgIGRvZGdlRGlyOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGogPSB0aGlzLmRlZmF1bHRKb2ludHM7XG5cbiAgICBpZiAobW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5ib2R5UGl2b3QucG9zaXRpb24uc2V0KDAsIDAsIDApO1xuICAgICAgaWYgKHRoaXMuZGVmYXVsdFJvb3QpIHtcbiAgICAgICAgdGhpcy5kZWZhdWx0Um9vdC5wb3NpdGlvbi55ID0gMDtcbiAgICAgICAgdGhpcy5kZWZhdWx0Um9vdC5zY2FsZS5zZXQoMSwgMSwgMSk7XG4gICAgICB9XG4gICAgICB0aGlzLmJvZHlQaXZvdC5yb3RhdGlvbi5zZXQoMCwgTWF0aC5QSSwgMCk7XG4gICAgICBjb25zdCBib2IgPSBNYXRoLnNpbihlbGFwc2VkICogMy4yKSAqIDAuMDQ7XG4gICAgICBpZiAoai5wZWx2aXMpIGoucGVsdmlzLnBvc2l0aW9uLnkgPSAwLjgyICsgYm9iO1xuICAgICAgaWYgKGoudG9yc28pIGoudG9yc28ucm90YXRpb24uc2V0KDAuMDUsIE1hdGguc2luKGVsYXBzZWQgKiAxLjYpICogMC4wOCwgMCk7XG4gICAgICBpZiAoai5oZWFkKSBqLmhlYWQucm90YXRpb24uc2V0KC0wLjA1LCBNYXRoLnNpbihlbGFwc2VkICogMS44KSAqIDAuMTIsIE1hdGguc2luKGVsYXBzZWQgKiAyLjIpICogMC4wNik7XG4gICAgICBpZiAoai5wb255dGFpbCkgai5wb255dGFpbC5yb3RhdGlvbi5zZXQoMC4xICsgTWF0aC5zaW4oZWxhcHNlZCAqIDMuMikgKiAwLjE0LCAwLCBNYXRoLnNpbihlbGFwc2VkICogMi4wKSAqIDAuMSk7XG4gICAgICBpZiAoai5yaWdodFVwcGVyQXJtKSBqLnJpZ2h0VXBwZXJBcm0ucm90YXRpb24uc2V0KDAuMiwgMCwgMi41NSArIE1hdGguc2luKGVsYXBzZWQgKiA3LjUpICogMC4yNSk7XG4gICAgICBpZiAoai5yaWdodEZvcmVhcm0pIGoucmlnaHRGb3JlYXJtLnJvdGF0aW9uLnNldCgwLCAwLCAwLjM1ICsgTWF0aC5zaW4oZWxhcHNlZCAqIDcuNSkgKiAwLjIyKTtcbiAgICAgIGlmIChqLnJpZ2h0SGFuZCkgai5yaWdodEhhbmQucm90YXRpb24uc2V0KDAsIDAsIDApO1xuICAgICAgaWYgKGoubGVmdFVwcGVyQXJtKSBqLmxlZnRVcHBlckFybS5yb3RhdGlvbi5zZXQoMC4xLCAwLCAtMC41NSk7XG4gICAgICBpZiAoai5sZWZ0Rm9yZWFybSkgai5sZWZ0Rm9yZWFybS5yb3RhdGlvbi5zZXQoMC4zNSwgMCwgMC44NSk7XG4gICAgICBpZiAoai5sZWZ0SGFuZCkgai5sZWZ0SGFuZC5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgICBpZiAoai5sZWZ0VGhpZ2gpIGoubGVmdFRoaWdoLnJvdGF0aW9uLnNldCgwLjA2LCAwLCAtMC4wNSk7XG4gICAgICBpZiAoai5sZWZ0U2hpbikgai5sZWZ0U2hpbi5yb3RhdGlvbi5zZXQoLTAuMDgsIDAsIDApO1xuICAgICAgaWYgKGoucmlnaHRUaGlnaCkgai5yaWdodFRoaWdoLnJvdGF0aW9uLnNldCgtMC4wNCwgMCwgMC4wNSk7XG4gICAgICBpZiAoai5yaWdodFNoaW4pIGoucmlnaHRTaGluLnJvdGF0aW9uLnNldCgtMC4wNSwgMCwgMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKG1vZGUgPT09ICdzdW1taXQnKSB7XG4gICAgICB0aGlzLmJvZHlQaXZvdC5wb3NpdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgICBjb25zdCB7IGp1bXBIZWlnaHQsIGFpckZhY3RvciwgY3JvdWNoRmFjdG9yLCBzcXVhc2hYLCBzcXVhc2hZLCBzcGluWSB9ID0gdGhpcy5jb21wdXRlU3VtbWl0SnVtcFN0YXRlKCk7XG4gICAgICBjb25zdCB3YXZlID0gTWF0aC5zaW4odGhpcy5zdW1taXRUaW1lICogMTEuMCkgKiAwLjIyO1xuICAgICAgLy8gRmFjZSBjYW1lcmEgKCtaKSB3aXRoIGpveWZ1bCBwZXJpb2RpYyBzcGluXG4gICAgICB0aGlzLmJvZHlQaXZvdC5yb3RhdGlvbi5zZXQoMCwgTWF0aC5QSSArIHNwaW5ZLCBNYXRoLnNpbih0aGlzLnN1bW1pdFRpbWUgKiA0LjUpICogMC4wNiAqIGFpckZhY3Rvcik7XG4gICAgICBpZiAodGhpcy5kZWZhdWx0Um9vdCkge1xuICAgICAgICB0aGlzLmRlZmF1bHRSb290LnBvc2l0aW9uLnkgPSBqdW1wSGVpZ2h0O1xuICAgICAgICB0aGlzLmRlZmF1bHRSb290LnNjYWxlLnNldChzcXVhc2hYLCBzcXVhc2hZLCBzcXVhc2hYKTtcbiAgICAgIH1cbiAgICAgIGlmIChqLnBlbHZpcykgai5wZWx2aXMucG9zaXRpb24ueSA9IDAuODIgLSBjcm91Y2hGYWN0b3IgKiAwLjEyO1xuICAgICAgaWYgKGoudG9yc28pIGoudG9yc28ucm90YXRpb24uc2V0KC0wLjA4IC0gYWlyRmFjdG9yICogMC4wOCwgTWF0aC5zaW4odGhpcy5zdW1taXRUaW1lICogMy4yKSAqIDAuMTQsIDApO1xuICAgICAgaWYgKGouaGVhZCkgai5oZWFkLnJvdGF0aW9uLnNldCgwLjE0ICogYWlyRmFjdG9yLCBNYXRoLnNpbih0aGlzLnN1bW1pdFRpbWUgKiAzLjIpICogMC4xMiwgTWF0aC5zaW4odGhpcy5zdW1taXRUaW1lICogNS4wKSAqIDAuMDgpO1xuICAgICAgaWYgKGoucG9ueXRhaWwpIGoucG9ueXRhaWwucm90YXRpb24uc2V0KDAuMyArIGFpckZhY3RvciAqIDAuNSArIE1hdGguc2luKHRoaXMuc3VtbWl0VGltZSAqIDEwKSAqIDAuMiwgMCwgMCk7XG4gICAgICAvLyBCb3RoIGFybXMgdGhyb3duIGhpZ2ggaW50byBhIFYtY2hlZXIhXG4gICAgICBpZiAoai5sZWZ0VXBwZXJBcm0pIGoubGVmdFVwcGVyQXJtLnJvdGF0aW9uLnNldCgwLjIyLCAwLCAtMi41NSAtIGFpckZhY3RvciAqIDAuMzUgLSB3YXZlKTtcbiAgICAgIGlmIChqLmxlZnRGb3JlYXJtKSBqLmxlZnRGb3JlYXJtLnJvdGF0aW9uLnNldCgwLCAwLCAtMC4yNSAtIHdhdmUgKiAwLjUpO1xuICAgICAgaWYgKGoubGVmdEhhbmQpIGoubGVmdEhhbmQucm90YXRpb24uc2V0KDAsIDAsIDApO1xuICAgICAgaWYgKGoucmlnaHRVcHBlckFybSkgai5yaWdodFVwcGVyQXJtLnJvdGF0aW9uLnNldCgwLjIyLCAwLCAyLjU1ICsgYWlyRmFjdG9yICogMC4zNSArIHdhdmUpO1xuICAgICAgaWYgKGoucmlnaHRGb3JlYXJtKSBqLnJpZ2h0Rm9yZWFybS5yb3RhdGlvbi5zZXQoMCwgMCwgMC4yNSArIHdhdmUgKiAwLjUpO1xuICAgICAgaWYgKGoucmlnaHRIYW5kKSBqLnJpZ2h0SGFuZC5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgICAvLyBFbmVyZ2V0aWMgbWlkLWFpciBrbmVlIHR1Y2sgJiBoYXBweSBWLXNwcmVhZCAoY2xpbWJlci5nbGIgZmFjZXMgLVo6ICtYIGxpZnRzIHRoaWdoIGZvcndhcmQsIC1YIGJlbmRzIGtuZWUgbmF0dXJhbGx5KVxuICAgICAgaWYgKGoubGVmdFRoaWdoKSBqLmxlZnRUaGlnaC5yb3RhdGlvbi5zZXQoMC4xNSArIGNyb3VjaEZhY3RvciAqIDAuNDUgKyBhaXJGYWN0b3IgKiAwLjU1LCAwLCAtMC4xNCAtIGFpckZhY3RvciAqIDAuMjIpO1xuICAgICAgaWYgKGoubGVmdFNoaW4pIGoubGVmdFNoaW4ucm90YXRpb24uc2V0KC0oMC4yICsgY3JvdWNoRmFjdG9yICogMC42NSArIGFpckZhY3RvciAqIDAuOTUpLCAwLCAwKTtcbiAgICAgIGlmIChqLnJpZ2h0VGhpZ2gpIGoucmlnaHRUaGlnaC5yb3RhdGlvbi5zZXQoMC4xNSArIGNyb3VjaEZhY3RvciAqIDAuNDUgKyBhaXJGYWN0b3IgKiAwLjU1LCAwLCAwLjE0ICsgYWlyRmFjdG9yICogMC4yMik7XG4gICAgICBpZiAoai5yaWdodFNoaW4pIGoucmlnaHRTaGluLnJvdGF0aW9uLnNldCgtKDAuMiArIGNyb3VjaEZhY3RvciAqIDAuNjUgKyBhaXJGYWN0b3IgKiAwLjk1KSwgMCwgMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKG1vZGUgPT09ICdmYWxsaW5nJykge1xuICAgICAgdGhpcy5ib2R5UGl2b3QucG9zaXRpb24uc2V0KDAsIDAsIDApO1xuICAgICAgaWYgKHRoaXMuZGVmYXVsdFJvb3QpIHtcbiAgICAgICAgdGhpcy5kZWZhdWx0Um9vdC5wb3NpdGlvbi55ID0gMDtcbiAgICAgICAgdGhpcy5kZWZhdWx0Um9vdC5zY2FsZS5zZXQoMSwgMSwgMSk7XG4gICAgICB9XG4gICAgICB0aGlzLmJvZHlQaXZvdC5yb3RhdGlvbi54ICs9IGR0ICogNS4yO1xuICAgICAgdGhpcy5ib2R5UGl2b3Qucm90YXRpb24ueiArPSBkdCAqIDIuNjtcbiAgICAgIGlmIChqLmxlZnRVcHBlckFybSkgai5sZWZ0VXBwZXJBcm0ucm90YXRpb24uc2V0KDAuOCwgMCwgLTIuMiArIE1hdGguc2luKGVsYXBzZWQgKiAxNikgKiAwLjQpO1xuICAgICAgaWYgKGoubGVmdEhhbmQpIGoubGVmdEhhbmQucm90YXRpb24uc2V0KDAsIDAsIDApO1xuICAgICAgaWYgKGoucmlnaHRVcHBlckFybSkgai5yaWdodFVwcGVyQXJtLnJvdGF0aW9uLnNldCgwLjgsIDAsIDIuMiAtIE1hdGguc2luKGVsYXBzZWQgKiAxNikgKiAwLjQpO1xuICAgICAgaWYgKGoucmlnaHRIYW5kKSBqLnJpZ2h0SGFuZC5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgICBpZiAoai5sZWZ0VGhpZ2gpIGoubGVmdFRoaWdoLnJvdGF0aW9uLnNldCgwLjU1LCAwLCAtMC4yNSk7XG4gICAgICBpZiAoai5sZWZ0U2hpbikgai5sZWZ0U2hpbi5yb3RhdGlvbi5zZXQoLTAuNTUsIDAsIDApO1xuICAgICAgaWYgKGoucmlnaHRUaGlnaCkgai5yaWdodFRoaWdoLnJvdGF0aW9uLnNldCgtMC4yNSwgMCwgMC4yNSk7XG4gICAgICBpZiAoai5yaWdodFNoaW4pIGoucmlnaHRTaGluLnJvdGF0aW9uLnNldCgtMC4zNSwgMCwgMCk7XG4gICAgICBpZiAoai5wb255dGFpbCkgai5wb255dGFpbC5yb3RhdGlvbi5zZXQoLTAuNiwgMCwgTWF0aC5zaW4oZWxhcHNlZCAqIDE4KSAqIDAuMyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2xpbWJpbmcgLyBIaXQgbW9kZXM6IGh1ZyBjbG9zZXIgdG8gdGhlIGNsaWZmIGZhY2Ugc28gaGFuZHMgcGxhbnQgbmF0dXJhbGx5IHdpdGggYmVudCBlbGJvd3NcbiAgICB0aGlzLmJvZHlQaXZvdC5wb3NpdGlvbi5zZXQoMCwgMCwgLTAuMTApO1xuICAgIGlmICh0aGlzLmRlZmF1bHRSb290KSB7XG4gICAgICB0aGlzLmRlZmF1bHRSb290LnBvc2l0aW9uLnkgPSAwO1xuICAgICAgdGhpcy5kZWZhdWx0Um9vdC5zY2FsZS5zZXQoMSwgMSwgMSk7XG4gICAgfVxuICAgIGNvbnN0IGxlYW5aID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKC12eCAqIDAuMDU1IC0gZG9kZ2VEaXIgKiAwLjM1LCAtMC40NSwgMC40NSk7XG4gICAgdGhpcy5ib2R5UGl2b3Qucm90YXRpb24uc2V0KDAsIDAsIFRIUkVFLk1hdGhVdGlscy5sZXJwKHRoaXMuYm9keVBpdm90LnJvdGF0aW9uLnosIGxlYW5aLCBNYXRoLm1pbigxLCBkdCAqIDE0KSkpO1xuXG4gICAgY29uc3QgcyA9IE1hdGguc2luKHRoaXMuY2xpbWJQaGFzZSk7XG4gICAgY29uc3QgYyA9IE1hdGguY29zKHRoaXMuY2xpbWJQaGFzZSk7XG5cbiAgICBpZiAobW9kZSA9PT0gJ2hpdCcpIHtcbiAgICAgIGlmIChqLnBlbHZpcykgai5wZWx2aXMucG9zaXRpb24ueSA9IDAuNzg7XG4gICAgICBpZiAoai50b3Jzbykgai50b3Jzby5yb3RhdGlvbi5zZXQoLTAuMjgsIDAsIE1hdGguc2luKGVsYXBzZWQgKiAyOCkgKiAwLjE2KTtcbiAgICAgIGlmIChqLmhlYWQpIGouaGVhZC5yb3RhdGlvbi5zZXQoMC4zMiwgMCwgMCk7XG4gICAgICBpZiAoai5sZWZ0VXBwZXJBcm0pIGoubGVmdFVwcGVyQXJtLnJvdGF0aW9uLnNldCgxLjUsIDAsIC0wLjkpO1xuICAgICAgaWYgKGoubGVmdEZvcmVhcm0pIGoubGVmdEZvcmVhcm0ucm90YXRpb24uc2V0KDAuMzUsIDAsIDAuMTUpO1xuICAgICAgaWYgKGoubGVmdEhhbmQpIGoubGVmdEhhbmQucm90YXRpb24uc2V0KDAsIDAsIDApO1xuICAgICAgaWYgKGoucmlnaHRVcHBlckFybSkgai5yaWdodFVwcGVyQXJtLnJvdGF0aW9uLnNldCgxLjUsIDAsIDAuOSk7XG4gICAgICBpZiAoai5yaWdodEZvcmVhcm0pIGoucmlnaHRGb3JlYXJtLnJvdGF0aW9uLnNldCgwLjM1LCAwLCAtMC4xNSk7XG4gICAgICBpZiAoai5yaWdodEhhbmQpIGoucmlnaHRIYW5kLnJvdGF0aW9uLnNldCgwLCAwLCAwKTtcbiAgICAgIGlmIChqLmxlZnRUaGlnaCkgai5sZWZ0VGhpZ2gucm90YXRpb24uc2V0KDAuNDUsIDAsIC0wLjIyKTtcbiAgICAgIGlmIChqLmxlZnRTaGluKSBqLmxlZnRTaGluLnJvdGF0aW9uLnNldCgtMC42NSwgMCwgMCk7XG4gICAgICBpZiAoai5yaWdodFRoaWdoKSBqLnJpZ2h0VGhpZ2gucm90YXRpb24uc2V0KDAuNDUsIDAsIDAuMjIpO1xuICAgICAgaWYgKGoucmlnaHRTaGluKSBqLnJpZ2h0U2hpbi5yb3RhdGlvbi5zZXQoLTAuNjUsIDAsIDApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGxvb2tVcCA9IHRoaXMub3ZlcmhlYWRMb29rQmxlbmQ7XG4gICAgY29uc3QgYnJlYXRoID0gTWF0aC5zaW4oZWxhcHNlZCAqIDIuNikgKiAwLjAwOCAqICgxIC0gdGhpcy5yZWFjaEFjdGl2aXR5QmxlbmQpO1xuICAgIGlmIChqLnBlbHZpcykgai5wZWx2aXMucG9zaXRpb24ueSA9IDAuODIgKyBNYXRoLmFicyhzKSAqIDAuMDQyICsgYnJlYXRoO1xuICAgIGlmIChqLnRvcnNvKSBqLnRvcnNvLnJvdGF0aW9uLnNldCgwLjEwICsgbG9va1VwICogMC4wNiwgLXMgKiAwLjE0LCAtcyAqIDAuMDUpO1xuICAgIGlmIChqLmhlYWQpIGouaGVhZC5yb3RhdGlvbi5zZXQoVEhSRUUuTWF0aFV0aWxzLmxlcnAoMC4zNiwgMS40MCwgbG9va1VwKSwgcyAqIDAuMDgsIDApO1xuICAgIGlmIChqLnBvbnl0YWlsKSBqLnBvbnl0YWlsLnJvdGF0aW9uLnNldCgwLjI4IC0gbG9va1VwICogMC4zMCArIE1hdGguYWJzKGMpICogMC4yMiwgMCwgLXZ4ICogMC4wOCArIHMgKiAwLjE2KTtcblxuICAgIC8vIENsaW1iZXIgZmFjZXMgLVo6ICtYIHJvdGF0ZXMgdGhpZ2ggZm9yd2FyZCB0b3dhcmQgY2xpZmYsIC1YIGJlbmRzIHNoaW4gYmFja3dhcmQgbmF0dXJhbGx5IGF0IGtuZWVcbiAgICBpZiAoai5sZWZ0VGhpZ2gpIGoubGVmdFRoaWdoLnJvdGF0aW9uLnNldCgwLjcyICsgcyAqIDAuNDIsIDAsIC0wLjI2KTtcbiAgICBpZiAoai5sZWZ0U2hpbikgai5sZWZ0U2hpbi5yb3RhdGlvbi5zZXQoLTAuOTUgLSBzICogMC4zOCwgMCwgMCk7XG4gICAgaWYgKGoucmlnaHRUaGlnaCkgai5yaWdodFRoaWdoLnJvdGF0aW9uLnNldCgwLjcyIC0gcyAqIDAuNDIsIDAsIDAuMjYpO1xuICAgIGlmIChqLnJpZ2h0U2hpbikgai5yaWdodFNoaW4ucm90YXRpb24uc2V0KC0wLjk1ICsgcyAqIDAuMzgsIDAsIDApO1xuXG4gICAgLy8gU29sdmUgZXhhY3Qgd29ybGQtc3BhY2UgMi1ib25lIElLIHNvIGJvdGggaGFuZHMgdmlzaWJseSByZWFjaCBhbmQgcHJlc3Mgb250byB0aGUgY2xpZmYgcm9jayFcbiAgICBpZiAoai5sZWZ0VXBwZXJBcm0gJiYgai5sZWZ0Rm9yZWFybSAmJiBqLnJpZ2h0VXBwZXJBcm0gJiYgai5yaWdodEZvcmVhcm0pIHtcbiAgICAgIHRoaXMuZ3JvdXAudXBkYXRlTWF0cml4V29ybGQodHJ1ZSk7XG4gICAgICBqLmxlZnRVcHBlckFybS5nZXRXb3JsZFBvc2l0aW9uKHRoaXMuX2lrU2hvdWxkZXJMKTtcbiAgICAgIGoucmlnaHRVcHBlckFybS5nZXRXb3JsZFBvc2l0aW9uKHRoaXMuX2lrU2hvdWxkZXJSKTtcblxuICAgICAgY29uc3QgZGVmYXVsdEFybVJlYWNoID0gMC40NDtcbiAgICAgIGNvbnN0IGxlZnRTdGF0ZSA9IHRoaXMuY29tcHV0ZUhhbmRDeWNsZVRhcmdldCgnbGVmdCcsIDAsIHRoaXMuX2lrU2hvdWxkZXJMLCBkZWZhdWx0QXJtUmVhY2gsIHZ4LCB0aGlzLl9pa1RhcmdldEwpO1xuICAgICAgY29uc3QgcmlnaHRTdGF0ZSA9IHRoaXMuY29tcHV0ZUhhbmRDeWNsZVRhcmdldCgncmlnaHQnLCBNYXRoLlBJLCB0aGlzLl9pa1Nob3VsZGVyUiwgZGVmYXVsdEFybVJlYWNoLCB2eCwgdGhpcy5faWtUYXJnZXRSKTtcblxuICAgICAgLy8gTmF0dXJhbCByb2NrLWNsaW1iZXIgZWxib3cgZmxhcmU6IG91dHdhcmQsIHNsaWdodGx5IGRvd24sIGFuZCBiYWNrIGF3YXkgZnJvbSB0aGUgY2xpZmYgKCtaKVxuICAgICAgdGhpcy5faWtQb2xlTC5zZXQoLTAuNjgsIC0wLjQ1LCAwLjU4KS5ub3JtYWxpemUoKTtcbiAgICAgIHRoaXMuX2lrUG9sZVIuc2V0KDAuNjgsIC0wLjQ1LCAwLjU4KS5ub3JtYWxpemUoKTtcblxuICAgICAgdGhpcy5zb2x2ZVR3b0JvbmVBcm1JSyhcbiAgICAgICAgai5sZWZ0VXBwZXJBcm0sXG4gICAgICAgIHRoaXMuaWRlbnRpdHlRdWF0LFxuICAgICAgICBqLmxlZnRGb3JlYXJtLFxuICAgICAgICB0aGlzLmlkZW50aXR5UXVhdCxcbiAgICAgICAgai5sZWZ0SGFuZCA/PyBudWxsLFxuICAgICAgICB0aGlzLl9pa1RhcmdldEwsXG4gICAgICAgIHRoaXMuX2lrUG9sZUwsXG4gICAgICAgIHRoaXMubGVmdEhhbmRXb3JsZCxcbiAgICAgICk7XG4gICAgICB0aGlzLnNvbHZlVHdvQm9uZUFybUlLKFxuICAgICAgICBqLnJpZ2h0VXBwZXJBcm0sXG4gICAgICAgIHRoaXMuaWRlbnRpdHlRdWF0LFxuICAgICAgICBqLnJpZ2h0Rm9yZWFybSxcbiAgICAgICAgdGhpcy5pZGVudGl0eVF1YXQsXG4gICAgICAgIGoucmlnaHRIYW5kID8/IG51bGwsXG4gICAgICAgIHRoaXMuX2lrVGFyZ2V0UixcbiAgICAgICAgdGhpcy5faWtQb2xlUixcbiAgICAgICAgdGhpcy5yaWdodEhhbmRXb3JsZCxcbiAgICAgICk7XG5cbiAgICAgIC8vIEFuZ2xlIHdyaXN0cyBzbyBwYWxtcyBwcmVzcy9ob29rIGZpcm1seSBvbnRvIHRoZSBjbGlmZiBmYWNlIHdoZW4gcGxhbnRlZFxuICAgICAgaWYgKGoubGVmdEhhbmQpIHtcbiAgICAgICAgai5sZWZ0SGFuZC5yb3RhdGlvbi5zZXQoLTAuMjggLSBsZWZ0U3RhdGUuZ3JpcCAqIDAuMzQsIDAsIDAuMTIgKiBsZWZ0U3RhdGUuZ3JpcCk7XG4gICAgICB9XG4gICAgICBpZiAoai5yaWdodEhhbmQpIHtcbiAgICAgICAgai5yaWdodEhhbmQucm90YXRpb24uc2V0KC0wLjI4IC0gcmlnaHRTdGF0ZS5ncmlwICogMC4zNCwgMCwgLTAuMTIgKiByaWdodFN0YXRlLmdyaXApO1xuICAgICAgfVxuXG4gICAgICAvLyBUcmlnZ2VyIHN1YnRsZSBjaGFsay9kdXN0IHB1ZmYgcmlnaHQgYXQgdGhlIGNsaWZmIHN1cmZhY2Ugb24gZWFjaCBoYW5kIHBsYW50XG4gICAgICBpZiAobGVmdFN0YXRlLnBsYW50ZWQgJiYgIXRoaXMucHJldkxlZnRQbGFudGVkICYmIG1vdmVTcGVlZCA+IDAuMjUpIHtcbiAgICAgICAgdGhpcy5jb250YWN0UHVmZnMuc3Bhd24odGhpcy5sZWZ0SGFuZFdvcmxkLngsIHRoaXMubGVmdEhhbmRXb3JsZC55LCBDTElGRl9DT05TVEFOVFMuQ0xJRkZfWiArIDAuMDY1KTtcbiAgICAgIH1cbiAgICAgIGlmIChyaWdodFN0YXRlLnBsYW50ZWQgJiYgIXRoaXMucHJldlJpZ2h0UGxhbnRlZCAmJiBtb3ZlU3BlZWQgPiAwLjI1KSB7XG4gICAgICAgIHRoaXMuY29udGFjdFB1ZmZzLnNwYXduKHRoaXMucmlnaHRIYW5kV29ybGQueCwgdGhpcy5yaWdodEhhbmRXb3JsZC55LCBDTElGRl9DT05TVEFOVFMuQ0xJRkZfWiArIDAuMDY1KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucHJldkxlZnRQbGFudGVkID0gbGVmdFN0YXRlLnBsYW50ZWQ7XG4gICAgICB0aGlzLnByZXZSaWdodFBsYW50ZWQgPSByaWdodFN0YXRlLnBsYW50ZWQ7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDdXN0b21BdmF0YXJBbmltKFxuICAgIG1vZGU6IENsaW1iZXJBbmltTW9kZSxcbiAgICBkdDogbnVtYmVyLFxuICAgIGVsYXBzZWQ6IG51bWJlcixcbiAgICBtb3ZlU3BlZWQ6IG51bWJlcixcbiAgICB2eDogbnVtYmVyLFxuICAgIGRvZGdlRGlyOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIC8vIFZSTSAwLjAgZmFjZXMgLVogaW4gbG9jYWwgVC1wb3NlIChyaWdodCBhcm0gK1gsIGxlZnQgYXJtIC1YKSAtPiBYL1ogc2lnbiBkID0gLTFcbiAgICAvLyBWUk0gMS4wIGZhY2VzICtaIGluIGxvY2FsIFQtcG9zZSAobGVmdCBhcm0gK1gsIHJpZ2h0IGFybSAtWCkgLT4gWC9aIHNpZ24gZCA9ICsxXG4gICAgLy8gTG9jYWwgWS1heGlzIHJvdGF0aW9ucyBoYXZlIHRoZSBzYW1lIGFuYXRvbWljYWwgc2lnbiBpbiBib3RoIFZSTSAwLjAgYW5kIFZSTSAxLjAuXG4gICAgY29uc3QgZCA9IHRoaXMudnJtSXMxMCA/IDEgOiAtMTtcblxuICAgIGlmIChtb2RlID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmJvZHlQaXZvdC5wb3NpdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgICB0aGlzLmJvZHlQaXZvdC5yb3RhdGlvbi5zZXQoMCwgTWF0aC5QSSwgMCk7XG4gICAgICBjb25zdCBib2IgPSBNYXRoLnNpbihlbGFwc2VkICogMy4yKSAqIDAuMDM1O1xuICAgICAgaWYgKHRoaXMuY3VzdG9tUm9vdCkge1xuICAgICAgICB0aGlzLmN1c3RvbVJvb3QucG9zaXRpb24ueSA9IHRoaXMuaGFzVnJtQm9uZXMgPyBib2IgKiAwLjUgOiBib2I7XG4gICAgICAgIHRoaXMuY3VzdG9tUm9vdC5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgICAgIHRoaXMuY3VzdG9tUm9vdC5zY2FsZS5zZXQoMSwgMSwgMSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5oYXNWcm1Cb25lcykge1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnc3BpbmUnLCAwLjA0ICogZCwgTWF0aC5zaW4oZWxhcHNlZCAqIDEuNikgKiAwLjA4LCAwKTtcbiAgICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ2NoZXN0JywgMC4wMiAqIGQsIE1hdGguc2luKGVsYXBzZWQgKiAxLjYpICogMC4wNiwgMCk7XG4gICAgICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCduZWNrJywgMCwgMCwgMCk7XG4gICAgICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCdoZWFkJywgLTAuMDUgKiBkLCBNYXRoLnNpbihlbGFwc2VkICogMS44KSAqIDAuMTIsIE1hdGguc2luKGVsYXBzZWQgKiAyLjIpICogMC4wNSAqIGQpO1xuICAgICAgICAvLyBSaWdodCBhcm0gcmFpc2VkIHdhdmluZyBjaGVlcmZ1bGx5IChWUk0gMC4wOiArWiByYWlzZXMgcmlnaHQgYXJtOyBWUk0gMS4wOiAtWiByYWlzZXMgcmlnaHQgYXJtKVxuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgncmlnaHRVcHBlckFybScsIDAuMTUgKiBkLCAwLjIsICgtMC45NSAtIE1hdGguc2luKGVsYXBzZWQgKiA3LjIpICogMC4yMikgKiBkKTtcbiAgICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ3JpZ2h0TG93ZXJBcm0nLCAwLCAwLjE1LCAoLTAuNDUgLSBNYXRoLnNpbihlbGFwc2VkICogNy4yKSAqIDAuMjUpICogZCk7XG4gICAgICAgIC8vIExlZnQgYXJtIHJlbGF4ZWQgZG93biBhdCBzaWRlIChWUk0gMC4wOiArWiBsb3dlcnMgbGVmdCBhcm07IFZSTSAxLjA6IC1aIGxvd2VycyBsZWZ0IGFybSlcbiAgICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ2xlZnRVcHBlckFybScsIDAuMDggKiBkLCAtMC4xLCAtMS4xNSAqIGQpO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbGVmdExvd2VyQXJtJywgMCwgLTAuMjUsIC0wLjIgKiBkKTtcbiAgICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ2xlZnRVcHBlckxlZycsIC0wLjA0ICogZCwgMCwgLTAuMDQgKiBkKTtcbiAgICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ2xlZnRMb3dlckxlZycsIDAuMDYgKiBkLCAwLCAwKTtcbiAgICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ3JpZ2h0VXBwZXJMZWcnLCAwLjA0ICogZCwgMCwgMC4wNCAqIGQpO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgncmlnaHRMb3dlckxlZycsIDAuMDQgKiBkLCAwLCAwKTtcbiAgICAgICAgdGhpcy5yZXNldFZybUhhbmRzQW5kRmluZ2VycygpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChtb2RlID09PSAnc3VtbWl0Jykge1xuICAgICAgdGhpcy5ib2R5UGl2b3QucG9zaXRpb24uc2V0KDAsIDAsIDApO1xuICAgICAgY29uc3QgeyBqdW1wSGVpZ2h0LCBhaXJGYWN0b3IsIGNyb3VjaEZhY3Rvciwgc3F1YXNoWCwgc3F1YXNoWSwgc3BpblkgfSA9IHRoaXMuY29tcHV0ZVN1bW1pdEp1bXBTdGF0ZSgpO1xuICAgICAgY29uc3Qgd2F2ZSA9IE1hdGguc2luKHRoaXMuc3VtbWl0VGltZSAqIDExLjApICogMC4yNDtcbiAgICAgIHRoaXMuYm9keVBpdm90LnJvdGF0aW9uLnNldCgwLCBNYXRoLlBJICsgc3BpblksIE1hdGguc2luKHRoaXMuc3VtbWl0VGltZSAqIDQuNSkgKiAwLjA3ICogYWlyRmFjdG9yKTtcblxuICAgICAgaWYgKHRoaXMuY3VzdG9tUm9vdCkge1xuICAgICAgICB0aGlzLmN1c3RvbVJvb3QucG9zaXRpb24ueSA9IGp1bXBIZWlnaHQ7XG4gICAgICAgIHRoaXMuY3VzdG9tUm9vdC5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgICAgIHRoaXMuY3VzdG9tUm9vdC5zY2FsZS5zZXQoc3F1YXNoWCwgc3F1YXNoWSwgc3F1YXNoWCk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmhhc1ZybUJvbmVzKSB7XG4gICAgICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCdzcGluZScsICgtMC4wNiAtIGFpckZhY3RvciAqIDAuMDgpICogZCwgTWF0aC5zaW4odGhpcy5zdW1taXRUaW1lICogMy4yKSAqIDAuMTIsIDApO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnY2hlc3QnLCAtMC4wNiAqIGFpckZhY3RvciAqIGQsIDAsIDApO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbmVjaycsIDAsIDAsIDApO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnaGVhZCcsIC0wLjE0ICogYWlyRmFjdG9yICogZCwgTWF0aC5zaW4odGhpcy5zdW1taXRUaW1lICogMy4yKSAqIDAuMSwgTWF0aC5zaW4odGhpcy5zdW1taXRUaW1lICogNS4wKSAqIDAuMDggKiBkKTtcbiAgICAgICAgLy8gQm90aCBhcm1zIHRocm93biBoaWdoIGludG8gYSBWLWNoZWVyIVxuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbGVmdFVwcGVyQXJtJywgMC4xNSAqIGQsIC0wLjE1LCAoMC45NSArIGFpckZhY3RvciAqIDAuMjggKyB3YXZlKSAqIGQpO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbGVmdExvd2VyQXJtJywgMCwgMCwgKDAuMTggKyB3YXZlICogMC40KSAqIGQpO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgncmlnaHRVcHBlckFybScsIDAuMTUgKiBkLCAwLjE1LCAoLTAuOTUgLSBhaXJGYWN0b3IgKiAwLjI4IC0gd2F2ZSkgKiBkKTtcbiAgICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ3JpZ2h0TG93ZXJBcm0nLCAwLCAwLCAoLTAuMTggLSB3YXZlICogMC40KSAqIGQpO1xuICAgICAgICAvLyBIYXBweSBtaWQtYWlyIGtuZWUgdHVjayAmIGNyb3VjaFxuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbGVmdFVwcGVyTGVnJywgKC0wLjEyIC0gY3JvdWNoRmFjdG9yICogMC40IC0gYWlyRmFjdG9yICogMC41MikgKiBkLCAwLCAoMC4wOCArIGFpckZhY3RvciAqIDAuMTgpICogZCk7XG4gICAgICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCdsZWZ0TG93ZXJMZWcnLCAoMC4xOCArIGNyb3VjaEZhY3RvciAqIDAuNjUgKyBhaXJGYWN0b3IgKiAwLjkpICogZCwgMCwgMCk7XG4gICAgICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCdyaWdodFVwcGVyTGVnJywgKC0wLjEyIC0gY3JvdWNoRmFjdG9yICogMC40IC0gYWlyRmFjdG9yICogMC41MikgKiBkLCAwLCAoLTAuMDggLSBhaXJGYWN0b3IgKiAwLjE4KSAqIGQpO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgncmlnaHRMb3dlckxlZycsICgwLjE4ICsgY3JvdWNoRmFjdG9yICogMC42NSArIGFpckZhY3RvciAqIDAuOSkgKiBkLCAwLCAwKTtcbiAgICAgICAgdGhpcy5yZXNldFZybUhhbmRzQW5kRmluZ2VycygpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChtb2RlID09PSAnZmFsbGluZycpIHtcbiAgICAgIHRoaXMuYm9keVBpdm90LnBvc2l0aW9uLnNldCgwLCAwLCAwKTtcbiAgICAgIGlmICh0aGlzLmN1c3RvbVJvb3QpIHtcbiAgICAgICAgdGhpcy5jdXN0b21Sb290LnBvc2l0aW9uLnkgPSAwO1xuICAgICAgICB0aGlzLmN1c3RvbVJvb3Qucm90YXRpb24uc2V0KDAsIDAsIDApO1xuICAgICAgICB0aGlzLmN1c3RvbVJvb3Quc2NhbGUuc2V0KDEsIDEsIDEpO1xuICAgICAgfVxuICAgICAgdGhpcy5ib2R5UGl2b3Qucm90YXRpb24ueCArPSBkdCAqIDUuMjtcbiAgICAgIHRoaXMuYm9keVBpdm90LnJvdGF0aW9uLnogKz0gZHQgKiAyLjY7XG4gICAgICBpZiAodGhpcy5oYXNWcm1Cb25lcykge1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbmVjaycsIDAsIDAsIDApO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbGVmdFVwcGVyQXJtJywgLTAuNCAqIGQsIC0wLjMsICgwLjggKyBNYXRoLnNpbihlbGFwc2VkICogMTYpICogMC4zNSkgKiBkKTtcbiAgICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ3JpZ2h0VXBwZXJBcm0nLCAtMC40ICogZCwgMC4zLCAoLTAuOCAtIE1hdGguc2luKGVsYXBzZWQgKiAxNikgKiAwLjM1KSAqIGQpO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbGVmdFVwcGVyTGVnJywgLTAuNSAqIGQsIDAsIDAuMiAqIGQpO1xuICAgICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgncmlnaHRVcHBlckxlZycsIDAuMzUgKiBkLCAwLCAtMC4yICogZCk7XG4gICAgICAgIHRoaXMucmVzZXRWcm1IYW5kc0FuZEZpbmdlcnMoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDbGltYmluZyAvIEhpdCBtb2RlcyAoZmFjaW5nIGNsaWZmIC1aKTogaHVnIGNsb3NlciB0byB0aGUgY2xpZmYgd2FsbCBmb3IgbmF0dXJhbCBoYW5kLXRvLXJvY2sgY29udGFjdFxuICAgIHRoaXMuYm9keVBpdm90LnBvc2l0aW9uLnNldCgwLCAwLCAtMC4wOSk7XG4gICAgY29uc3QgbGVhblogPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoLXZ4ICogMC4wNTUgLSBkb2RnZURpciAqIDAuMzUsIC0wLjQ1LCAwLjQ1KTtcbiAgICB0aGlzLmJvZHlQaXZvdC5yb3RhdGlvbi5zZXQoMCwgMCwgVEhSRUUuTWF0aFV0aWxzLmxlcnAodGhpcy5ib2R5UGl2b3Qucm90YXRpb24ueiwgbGVhblosIE1hdGgubWluKDEsIGR0ICogMTQpKSk7XG5cbiAgICBjb25zdCBzID0gTWF0aC5zaW4odGhpcy5jbGltYlBoYXNlKTtcblxuICAgIGlmICh0aGlzLmN1c3RvbVJvb3QpIHtcbiAgICAgIGNvbnN0IGJyZWF0aCA9IE1hdGguc2luKGVsYXBzZWQgKiAyLjYpICogMC4wMDggKiAoMSAtIHRoaXMucmVhY2hBY3Rpdml0eUJsZW5kKTtcbiAgICAgIHRoaXMuY3VzdG9tUm9vdC5wb3NpdGlvbi55ID0gdGhpcy5oYXNWcm1Cb25lcyA/IE1hdGguYWJzKHMpICogMC4wMzIgKyBicmVhdGggOiBNYXRoLmFicyhzKSAqIDAuMDg7XG4gICAgICB0aGlzLmN1c3RvbVJvb3Quc2NhbGUuc2V0KDEsIDEsIDEpO1xuICAgIH1cblxuICAgIGlmICghdGhpcy5oYXNWcm1Cb25lcykge1xuICAgICAgLy8gV2hvbGUtYm9keSBwcm9jZWR1cmFsIG1vdGlvbiBmYWxsYmFjayBmb3Igbm9uLWh1bWFub2lkIG1vZGVsc1xuICAgICAgaWYgKHRoaXMuY3VzdG9tUm9vdCkge1xuICAgICAgICB0aGlzLmN1c3RvbVJvb3Qucm90YXRpb24ueiA9IG1vZGUgPT09ICdoaXQnID8gTWF0aC5zaW4oZWxhcHNlZCAqIDI4KSAqIDAuMiA6IHMgKiAwLjE7XG4gICAgICAgIHRoaXMuY3VzdG9tUm9vdC5yb3RhdGlvbi54ID0gbW9kZSA9PT0gJ2hpdCcgPyAtMC4yNSA6IDAuMDY7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKG1vZGUgPT09ICdoaXQnKSB7XG4gICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnc3BpbmUnLCAtMC4yNSAqIGQsIDAsIE1hdGguc2luKGVsYXBzZWQgKiAyOCkgKiAwLjE2ICogZCk7XG4gICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbmVjaycsIDAsIDAsIDApO1xuICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ2hlYWQnLCAtMC4zICogZCwgMCwgMCk7XG4gICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbGVmdFVwcGVyQXJtJywgLTAuNCAqIGQsIC0wLjUsIDAuNSAqIGQpO1xuICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ3JpZ2h0VXBwZXJBcm0nLCAtMC40ICogZCwgMC41LCAtMC41ICogZCk7XG4gICAgICB0aGlzLnJlc2V0VnJtSGFuZHNBbmRGaW5nZXJzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIGNsaW1iaW5nIGN5Y2xlIG9uIFZSTSBodW1hbm9pZCBza2VsZXRvblxuICAgIGNvbnN0IGxvb2tVcCA9IHRoaXMub3ZlcmhlYWRMb29rQmxlbmQ7XG4gICAgY29uc3QgaGFzQ2hlc3QgPSBCb29sZWFuKHRoaXMudnJtQm9uZXMuY2hlc3QpO1xuICAgIGNvbnN0IHNwaW5lUGl0Y2ggPSBUSFJFRS5NYXRoVXRpbHMubGVycCgwLjA4LCBoYXNDaGVzdCA/IC0wLjEwIDogLTAuMjQsIGxvb2tVcCk7XG4gICAgY29uc3QgY2hlc3RQaXRjaCA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKDAuMDUsIC0wLjE4LCBsb29rVXApO1xuICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCdzcGluZScsIHNwaW5lUGl0Y2ggKiBkLCAtcyAqIDAuMTIsIC1zICogMC4wNCAqIGQpO1xuICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCdjaGVzdCcsIGNoZXN0UGl0Y2ggKiBkLCAtcyAqIDAuMDgsIDApO1xuICAgIGlmICh0aGlzLnZybUJvbmVzLm5lY2spIHtcbiAgICAgIC8vIERpc3RyaWJ1dGUgc3Ryb25nIHVwd2FyZCB0aWx0IHNtb290aGx5IGFjcm9zcyBzcGluZSwgY2hlc3QsIG5lY2ssIGFuZCBoZWFkXG4gICAgICAvLyBzbyB0aGUgYXZhdGFyJ3MgZmFjZSBjbGVhcmx5IGZhY2VzIHRoZSBvdmVyaGVhZCBjYW1lcmEgKH4xMDYgZGVnIHRvdGFsIHBpdGNoKVxuICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ25lY2snLCBUSFJFRS5NYXRoVXRpbHMubGVycCgwLCAtMC42MiwgbG9va1VwKSAqIGQsIDAsIDApO1xuICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ2hlYWQnLCBUSFJFRS5NYXRoVXRpbHMubGVycCgtMC4zNCwgLTAuOTYsIGxvb2tVcCkgKiBkLCBzICogMC4wOCwgMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCdoZWFkJywgVEhSRUUuTWF0aFV0aWxzLmxlcnAoLTAuMzQsIC0xLjUyLCBsb29rVXApICogZCwgcyAqIDAuMDgsIDApO1xuICAgIH1cblxuICAgIC8vIEFsdGVybmF0aW5nIGNsaW1iaW5nIGxlZ3MgcHVzaGluZyBvZmYgaG9sZHNcbiAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbGVmdFVwcGVyTGVnJywgKC0wLjY1IC0gcyAqIDAuNDApICogZCwgMCwgMC4yMiAqIGQpO1xuICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCdsZWZ0TG93ZXJMZWcnLCAoMC44OCArIHMgKiAwLjM2KSAqIGQsIDAsIDApO1xuXG4gICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ3JpZ2h0VXBwZXJMZWcnLCAoLTAuNjUgKyBzICogMC40MCkgKiBkLCAwLCAtMC4yMiAqIGQpO1xuICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCdyaWdodExvd2VyTGVnJywgKDAuODggLSBzICogMC4zNikgKiBkLCAwLCAwKTtcblxuICAgIC8vIFNvbHZlIGV4YWN0IHdvcmxkLXNwYWNlIDItYm9uZSBJSyBmb3IgVlJNIGFybXMgc28gaGFuZHMgcGh5c2ljYWxseSB0b3VjaCAmIGdyaXAgdGhlIGNsaWZmIGZhY2UhXG4gICAgY29uc3QgbFVwcGVyID0gdGhpcy52cm1Cb25lcy5sZWZ0VXBwZXJBcm07XG4gICAgY29uc3QgbExvd2VyID0gdGhpcy52cm1Cb25lcy5sZWZ0TG93ZXJBcm07XG4gICAgY29uc3QgclVwcGVyID0gdGhpcy52cm1Cb25lcy5yaWdodFVwcGVyQXJtO1xuICAgIGNvbnN0IHJMb3dlciA9IHRoaXMudnJtQm9uZXMucmlnaHRMb3dlckFybTtcblxuICAgIGlmIChsVXBwZXIgJiYgbExvd2VyICYmIHJVcHBlciAmJiByTG93ZXIpIHtcbiAgICAgIHRoaXMuZ3JvdXAudXBkYXRlTWF0cml4V29ybGQodHJ1ZSk7XG4gICAgICBsVXBwZXIubm9kZS5nZXRXb3JsZFBvc2l0aW9uKHRoaXMuX2lrU2hvdWxkZXJMKTtcbiAgICAgIHJVcHBlci5ub2RlLmdldFdvcmxkUG9zaXRpb24odGhpcy5faWtTaG91bGRlclIpO1xuXG4gICAgICAvLyBNZWFzdXJlIGFjdHVhbCBWUk0gYXJtIHJlYWNoIGR5bmFtaWNhbGx5IHNvIGFueSBhdmF0YXIgcHJvcG9ydGlvbiB3b3JrcyBzZWFtbGVzc2x5XG4gICAgICBsTG93ZXIubm9kZS5nZXRXb3JsZFBvc2l0aW9uKHRoaXMuX2lrRSk7XG4gICAgICBjb25zdCB1cHBlckxlbiA9IHRoaXMuX2lrU2hvdWxkZXJMLmRpc3RhbmNlVG8odGhpcy5faWtFKTtcbiAgICAgIGNvbnN0IGxIYW5kTm9kZSA9IHRoaXMudnJtQm9uZXMubGVmdEhhbmQ/Lm5vZGUgPz8gbnVsbDtcbiAgICAgIGNvbnN0IHJIYW5kTm9kZSA9IHRoaXMudnJtQm9uZXMucmlnaHRIYW5kPy5ub2RlID8/IG51bGw7XG4gICAgICBsZXQgbG93ZXJMZW4gPSB1cHBlckxlbiAqIDAuOTI7XG4gICAgICBpZiAobEhhbmROb2RlKSB7XG4gICAgICAgIGxIYW5kTm9kZS5nZXRXb3JsZFBvc2l0aW9uKHRoaXMuX2lrSCk7XG4gICAgICAgIGxvd2VyTGVuID0gdGhpcy5faWtFLmRpc3RhbmNlVG8odGhpcy5faWtIKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGFybVJlYWNoID0gTWF0aC5tYXgoMC4zNiwgdXBwZXJMZW4gKyBsb3dlckxlbik7XG5cbiAgICAgIGNvbnN0IGxlZnRTdGF0ZSA9IHRoaXMuY29tcHV0ZUhhbmRDeWNsZVRhcmdldCgnbGVmdCcsIDAsIHRoaXMuX2lrU2hvdWxkZXJMLCBhcm1SZWFjaCwgdngsIHRoaXMuX2lrVGFyZ2V0TCk7XG4gICAgICBjb25zdCByaWdodFN0YXRlID0gdGhpcy5jb21wdXRlSGFuZEN5Y2xlVGFyZ2V0KCdyaWdodCcsIE1hdGguUEksIHRoaXMuX2lrU2hvdWxkZXJSLCBhcm1SZWFjaCwgdngsIHRoaXMuX2lrVGFyZ2V0Uik7XG5cbiAgICAgIHRoaXMuX2lrUG9sZUwuc2V0KC0wLjY4LCAtMC40NSwgMC41OCkubm9ybWFsaXplKCk7XG4gICAgICB0aGlzLl9pa1BvbGVSLnNldCgwLjY4LCAtMC40NSwgMC41OCkubm9ybWFsaXplKCk7XG5cbiAgICAgIHRoaXMuc29sdmVUd29Cb25lQXJtSUsoXG4gICAgICAgIGxVcHBlci5ub2RlLFxuICAgICAgICBsVXBwZXIucmVzdFF1YXQsXG4gICAgICAgIGxMb3dlci5ub2RlLFxuICAgICAgICBsTG93ZXIucmVzdFF1YXQsXG4gICAgICAgIGxIYW5kTm9kZSxcbiAgICAgICAgdGhpcy5faWtUYXJnZXRMLFxuICAgICAgICB0aGlzLl9pa1BvbGVMLFxuICAgICAgICB0aGlzLmxlZnRIYW5kV29ybGQsXG4gICAgICApO1xuICAgICAgdGhpcy5zb2x2ZVR3b0JvbmVBcm1JSyhcbiAgICAgICAgclVwcGVyLm5vZGUsXG4gICAgICAgIHJVcHBlci5yZXN0UXVhdCxcbiAgICAgICAgckxvd2VyLm5vZGUsXG4gICAgICAgIHJMb3dlci5yZXN0UXVhdCxcbiAgICAgICAgckhhbmROb2RlLFxuICAgICAgICB0aGlzLl9pa1RhcmdldFIsXG4gICAgICAgIHRoaXMuX2lrUG9sZVIsXG4gICAgICAgIHRoaXMucmlnaHRIYW5kV29ybGQsXG4gICAgICApO1xuXG4gICAgICAvLyBPcmllbnQgcGFsbXMgZmxhdCBhZ2FpbnN0IHRoZSBjbGlmZiBmYWNlIGFuZCBjdXJsIGZpbmdlcnMgaW50byBhIHJvY2stZ3JpcHBpbmcgcG9zZSFcbiAgICAgIHRoaXMub3JpZW50VnJtSGFuZFRvQ2xpZmYoJ2xlZnQnLCBsZWZ0U3RhdGUuZ3JpcCk7XG4gICAgICB0aGlzLm9yaWVudFZybUhhbmRUb0NsaWZmKCdyaWdodCcsIHJpZ2h0U3RhdGUuZ3JpcCk7XG4gICAgICB0aGlzLmFwcGx5VnJtRmluZ2VyQ3VybChsZWZ0U3RhdGUuZ3JpcCwgcmlnaHRTdGF0ZS5ncmlwKTtcblxuICAgICAgLy8gU3VidGxlIGNoYWxrL2R1c3QgcHVmZiBvbiByb2NrIGNvbnRhY3RcbiAgICAgIGlmIChsZWZ0U3RhdGUucGxhbnRlZCAmJiAhdGhpcy5wcmV2TGVmdFBsYW50ZWQgJiYgbW92ZVNwZWVkID4gMC4yNSkge1xuICAgICAgICB0aGlzLmNvbnRhY3RQdWZmcy5zcGF3bih0aGlzLmxlZnRIYW5kV29ybGQueCwgdGhpcy5sZWZ0SGFuZFdvcmxkLnksIENMSUZGX0NPTlNUQU5UUy5DTElGRl9aICsgMC4wNjUpO1xuICAgICAgfVxuICAgICAgaWYgKHJpZ2h0U3RhdGUucGxhbnRlZCAmJiAhdGhpcy5wcmV2UmlnaHRQbGFudGVkICYmIG1vdmVTcGVlZCA+IDAuMjUpIHtcbiAgICAgICAgdGhpcy5jb250YWN0UHVmZnMuc3Bhd24odGhpcy5yaWdodEhhbmRXb3JsZC54LCB0aGlzLnJpZ2h0SGFuZFdvcmxkLnksIENMSUZGX0NPTlNUQU5UUy5DTElGRl9aICsgMC4wNjUpO1xuICAgICAgfVxuICAgICAgdGhpcy5wcmV2TGVmdFBsYW50ZWQgPSBsZWZ0U3RhdGUucGxhbnRlZDtcbiAgICAgIHRoaXMucHJldlJpZ2h0UGxhbnRlZCA9IHJpZ2h0U3RhdGUucGxhbnRlZDtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRmFsbGJhY2sgZm9yIHBhcnRpYWwgcmlncyBtaXNzaW5nIGxvd2VyQXJtIGJvbmVzXG4gICAgICBjb25zdCBjID0gTWF0aC5jb3ModGhpcy5jbGltYlBoYXNlKTtcbiAgICAgIHRoaXMuc2V0VnJtQm9uZURlbHRhKCdsZWZ0VXBwZXJBcm0nLCAoMC4zNSArIHMgKiAwLjI1KSAqIGQsIC0wLjk1IC0gYyAqIDAuMTIsICgwLjg1ICsgcyAqIDAuMzUpICogZCk7XG4gICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgnbGVmdExvd2VyQXJtJywgMCwgLTAuNTUgKyBzICogMC4yNSwgMC4yNSAqIGQpO1xuICAgICAgdGhpcy5zZXRWcm1Cb25lRGVsdGEoJ3JpZ2h0VXBwZXJBcm0nLCAoMC4zNSAtIHMgKiAwLjI1KSAqIGQsIDAuOTUgLSBjICogMC4xMiwgKC0wLjg1ICsgcyAqIDAuMzUpICogZCk7XG4gICAgICB0aGlzLnNldFZybUJvbmVEZWx0YSgncmlnaHRMb3dlckFybScsIDAsIDAuNTUgKyBzICogMC4yNSwgLTAuMjUgKiBkKTtcbiAgICB9XG4gIH1cbn1cbiIsICJleHBvcnQgdHlwZSBEaWZmaWN1bHR5SWQgPSAnZWFzeScgfCAnbm9ybWFsJyB8ICdoYXJkJztcblxuZXhwb3J0IHR5cGUgQ2FtZXJhTW9kZSA9ICdkZWZhdWx0JyB8ICd0b3BEb3duJztcblxuZXhwb3J0IHR5cGUgR2FtZVNjcmVlbiA9ICd0aXRsZScgfCAncGxheWluZycgfCAncGF1c2VkJyB8ICdmYWxsaW5nJyB8ICdjbGVhcicgfCAnZ2FtZW92ZXInO1xuXG5leHBvcnQgaW50ZXJmYWNlIERpZmZpY3VsdHlDb25maWcge1xuICBpZDogRGlmZmljdWx0eUlkO1xuICBsYWJlbEpwOiBzdHJpbmc7XG4gIHdhcm5pbmdUaW1lOiBudW1iZXI7ICAgICAgLy8gc2Vjb25kcyBvZiByZWQgbGluZSB3YXJuaW5nIGJlZm9yZSByb2NrIGRyb3BzXG4gIHJvY2tTcGVlZDogbnVtYmVyOyAgICAgICAgLy8gbS9zIGRvd253YXJkIHNwZWVkXG4gIHNwYXduSW50ZXJ2YWw6IG51bWJlcjsgICAgLy8gYmFzZSBzZWNvbmRzIGJldHdlZW4gcm9jayBzcGF3bnNcbiAgbWluU3Bhd25JbnRlcnZhbDogbnVtYmVyOyAvLyBmYXN0ZXN0IHNwYXduIGludGVydmFsIG5lYXIgc3VtbWl0XG4gIG1heEFjdGl2ZVJvY2tzOiBudW1iZXI7XG4gIGFpbWVkQmlhczogbnVtYmVyOyAgICAgICAgLy8gcHJvYmFiaWxpdHkgcm9jayB0YXJnZXRzIG5lYXIgcGxheWVyIFhcbiAgcm9ja1JhZGl1czogbnVtYmVyO1xufVxuXG5leHBvcnQgY29uc3QgRElGRklDVUxUSUVTOiBSZWNvcmQ8RGlmZmljdWx0eUlkLCBEaWZmaWN1bHR5Q29uZmlnPiA9IHtcbiAgZWFzeToge1xuICAgIGlkOiAnZWFzeScsXG4gICAgbGFiZWxKcDogJ1x1MzA0Qlx1MzA5M1x1MzA1Rlx1MzA5MycsXG4gICAgd2FybmluZ1RpbWU6IDEuNTUsXG4gICAgcm9ja1NwZWVkOiAxMS41LFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuMzUsXG4gICAgbWluU3Bhd25JbnRlcnZhbDogMC45NSxcbiAgICBtYXhBY3RpdmVSb2NrczogNCxcbiAgICBhaW1lZEJpYXM6IDAuMzUsXG4gICAgcm9ja1JhZGl1czogMC43MixcbiAgfSxcbiAgbm9ybWFsOiB7XG4gICAgaWQ6ICdub3JtYWwnLFxuICAgIGxhYmVsSnA6ICdcdTMwNzVcdTMwNjRcdTMwNDYnLFxuICAgIHdhcm5pbmdUaW1lOiAxLjE1LFxuICAgIHJvY2tTcGVlZDogMTYuMCxcbiAgICBzcGF3bkludGVydmFsOiAwLjk1LFxuICAgIG1pblNwYXduSW50ZXJ2YWw6IDAuNjIsXG4gICAgbWF4QWN0aXZlUm9ja3M6IDYsXG4gICAgYWltZWRCaWFzOiAwLjU1LFxuICAgIHJvY2tSYWRpdXM6IDAuNzYsXG4gIH0sXG4gIGhhcmQ6IHtcbiAgICBpZDogJ2hhcmQnLFxuICAgIGxhYmVsSnA6ICdcdTMwODBcdTMwNUFcdTMwNEJcdTMwNTdcdTMwNDQnLFxuICAgIHdhcm5pbmdUaW1lOiAwLjgwLFxuICAgIHJvY2tTcGVlZDogMjEuNSxcbiAgICBzcGF3bkludGVydmFsOiAwLjYyLFxuICAgIG1pblNwYXduSW50ZXJ2YWw6IDAuMzgsXG4gICAgbWF4QWN0aXZlUm9ja3M6IDksXG4gICAgYWltZWRCaWFzOiAwLjcyLFxuICAgIHJvY2tSYWRpdXM6IDAuODAsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ0xJRkZfQ09OU1RBTlRTID0ge1xuICBTVU1NSVRfSEVJR0hUOiA5MC4wLFxuICBIQUxGX1BMQVlfV0lEVEg6IDQuMyxcbiAgV0FMTF9XSURUSDogMTEuNixcbiAgQ0xJRkZfWjogMC4wLFxuICBQTEFZRVJfWjogMC40MixcbiAgTUFYX0xJVkVTOiAzLFxufSBhcyBjb25zdDtcblxuZXhwb3J0IGludGVyZmFjZSBCZXN0UmVjb3JkcyB7XG4gIGVhc3k6IG51bWJlciB8IG51bGw7XG4gIG5vcm1hbDogbnVtYmVyIHwgbnVsbDtcbiAgaGFyZDogbnVtYmVyIHwgbnVsbDtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYW1lSGFuZGxlIHtcbiAgc3RhdGU6IHtcbiAgICBzY3JlZW46IHN0cmluZztcbiAgICBpbnRlcm5hbFNjcmVlbjogR2FtZVNjcmVlbjtcbiAgICBkaWZmaWN1bHR5OiBEaWZmaWN1bHR5SWQ7XG4gICAgY2FtZXJhTW9kZTogQ2FtZXJhTW9kZTtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIGxpdmVzOiBudW1iZXI7XG4gICAgdGltZTogbnVtYmVyO1xuICAgIGFsdGl0dWRlOiBudW1iZXI7XG4gICAgc3VtbWl0SGVpZ2h0OiBudW1iZXI7XG4gICAgYWN0aXZlUm9ja3M6IG51bWJlcjtcbiAgICBnZW1zQ29sbGVjdGVkOiBudW1iZXI7XG4gICAgdG90YWxHZW1zOiBudW1iZXI7XG4gICAgYWN0aXZlTW9sZXM6IG51bWJlcjtcbiAgICBhdmF0YXJOYW1lOiBzdHJpbmc7XG4gICAgaXNDdXN0b21BdmF0YXI6IGJvb2xlYW47XG4gICAgcGxheWVyOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB6OiBudW1iZXI7IGRvZGdpbmc6IGJvb2xlYW47IGludnVsbmVyYWJsZTogYm9vbGVhbiB9O1xuICB9O1xuICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZDtcbiAgcGF1c2UoKTogdm9pZDtcbiAgcmVzdW1lKCk6IHZvaWQ7XG4gIHN0YXJ0KGRpZmZpY3VsdHk/OiBEaWZmaWN1bHR5SWQpOiB2b2lkO1xuICByZXR1cm5Ub1RpdGxlKCk6IHZvaWQ7XG4gIHNldERpZmZpY3VsdHkoZGlmZmljdWx0eTogRGlmZmljdWx0eUlkKTogdm9pZDtcbiAgc2V0Q2FtZXJhTW9kZShtb2RlOiBDYW1lcmFNb2RlKTogdm9pZDtcbiAgdG9nZ2xlQ2FtZXJhTW9kZSgpOiBDYW1lcmFNb2RlO1xuICByZWFjaFN1bW1pdCgpOiB2b2lkO1xuICB0cmlnZ2VySGl0KCk6IHZvaWQ7XG4gIHJlc2V0QXZhdGFyKCk6IHZvaWQ7XG4gIGxvYWRBdmF0YXJGcm9tQnVmZmVyKGJ1ZmZlcjogQXJyYXlCdWZmZXIsIGZpbGVOYW1lOiBzdHJpbmcpOiBQcm9taXNlPHN0cmluZz47XG59XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgaW50ZXJmYWNlIFdpbmRvdyB7XG4gICAgZ2FtZT86IEdhbWVIYW5kbGU7XG4gICAgcGlsbG93Zm9ydD86IHtcbiAgICAgIHN0b3JhZ2U/OiB7XG4gICAgICAgIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgICAgICAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gICAgICB9O1xuICAgICAgZ2FtZXBhZD86IHtcbiAgICAgICAgc2V0Q29udHJvbHMoY29udHJvbHM6IHtcbiAgICAgICAgICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICAgICAgICAgIGE/OiB0cnVlIHwgc3RyaW5nIHwgeyBsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZyB9O1xuICAgICAgICAgIGI/OiB0cnVlIHwgc3RyaW5nIHwgeyBsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZyB9O1xuICAgICAgICB9IHwgbnVsbCk6IHZvaWQ7XG4gICAgICB9O1xuICAgIH07XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFRpbWUoc2Vjb25kczogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICBjb25zdCBtaW5zID0gTWF0aC5mbG9vcihjbGFtcGVkIC8gNjApO1xuICBjb25zdCBzZWNzID0gTWF0aC5mbG9vcihjbGFtcGVkICUgNjApO1xuICBjb25zdCBjZW50aXMgPSBNYXRoLmZsb29yKChjbGFtcGVkIC0gTWF0aC5mbG9vcihjbGFtcGVkKSkgKiAxMDApO1xuICByZXR1cm4gYCR7U3RyaW5nKG1pbnMpLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKHNlY3MpLnBhZFN0YXJ0KDIsICcwJyl9LiR7U3RyaW5nKGNlbnRpcykucGFkU3RhcnQoMiwgJzAnKX1gO1xufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEdMVEZMb2FkZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvbG9hZGVycy9HTFRGTG9hZGVyLmpzJztcbmltcG9ydCB7IENMSUZGX0NPTlNUQU5UUyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlVG9vbkdyYWRpZW50TWFwKCk6IFRIUkVFLkRhdGFUZXh0dXJlIHtcbiAgY29uc3QgY29sb3JzID0gbmV3IFVpbnQ4QXJyYXkoWzEwNSwgMTcwLCAyMjUsIDI1NV0pO1xuICBjb25zdCB0ZXggPSBuZXcgVEhSRUUuRGF0YVRleHR1cmUoY29sb3JzLCBjb2xvcnMubGVuZ3RoLCAxLCBUSFJFRS5SZWRGb3JtYXQpO1xuICB0ZXgubWluRmlsdGVyID0gVEhSRUUuTmVhcmVzdEZpbHRlcjtcbiAgdGV4Lm1hZ0ZpbHRlciA9IFRIUkVFLk5lYXJlc3RGaWx0ZXI7XG4gIHRleC5nZW5lcmF0ZU1pcG1hcHMgPSBmYWxzZTtcbiAgdGV4LnVzZXJEYXRhLnNoYXJlZFRvb24gPSB0cnVlO1xuICB0ZXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICByZXR1cm4gdGV4O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29udmVydFRvQ2VsTWF0ZXJpYWwoXG4gIG1hdDogVEhSRUUuTWF0ZXJpYWwsXG4gIGdyYWRpZW50TWFwOiBUSFJFRS5EYXRhVGV4dHVyZSxcbik6IFRIUkVFLk1lc2hUb29uTWF0ZXJpYWwge1xuICBjb25zdCBzdGQgPSBtYXQgYXMgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWw7XG4gIGNvbnN0IGNvbG9yID0gc3RkLmNvbG9yID8gc3RkLmNvbG9yLmNsb25lKCkgOiBuZXcgVEhSRUUuQ29sb3IoMHhmZmZmZmYpO1xuICBjb25zdCBlbWlzc2l2ZSA9IHN0ZC5lbWlzc2l2ZSA/IHN0ZC5lbWlzc2l2ZS5jbG9uZSgpIDogbmV3IFRIUkVFLkNvbG9yKDB4MDAwMDAwKTtcbiAgY29uc3QgZW1pc3NpdmVJbnRlbnNpdHkgPSBzdGQuZW1pc3NpdmVJbnRlbnNpdHkgPz8gMDtcbiAgcmV0dXJuIG5ldyBUSFJFRS5NZXNoVG9vbk1hdGVyaWFsKHtcbiAgICBjb2xvcixcbiAgICBlbWlzc2l2ZSxcbiAgICBlbWlzc2l2ZUludGVuc2l0eTogZW1pc3NpdmUuZ2V0SGV4KCkgPT09IDAgPyAwIDogTWF0aC5tYXgoMC4zNSwgZW1pc3NpdmVJbnRlbnNpdHkpLFxuICAgIG1hcDogc3RkLm1hcCA/PyBudWxsLFxuICAgIGdyYWRpZW50TWFwLFxuICB9KTtcbn1cblxuLyoqXG4gKiBNZXJnZSBhIGxpc3Qgb2YgZmxhdC1jb2xvcmVkIHN0YXRpYyBtZXNoZXMgaW50byBhIHNpbmdsZSB2ZXJ0ZXgtY29sb3JlZCBCdWZmZXJHZW9tZXRyeVxuICogZXhwcmVzc2VkIGluIGBzcGFjZVJvb3RgJ3MgbG9jYWwgY29vcmRpbmF0ZSBzcGFjZS4gRHJhbWF0aWNhbGx5IGN1dHMgZHJhdyBjYWxscy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG1lcmdlTWVzaGVzVG9WZXJ0ZXhDb2xvckdlb21ldHJ5KFxuICBtZXNoZXM6IFRIUkVFLk1lc2hbXSxcbiAgc3BhY2VSb290OiBUSFJFRS5PYmplY3QzRCxcbik6IFRIUkVFLkJ1ZmZlckdlb21ldHJ5IHwgbnVsbCB7XG4gIGlmIChtZXNoZXMubGVuZ3RoID09PSAwKSByZXR1cm4gbnVsbDtcbiAgc3BhY2VSb290LnVwZGF0ZU1hdHJpeFdvcmxkKHRydWUpO1xuICBjb25zdCBpbnZSb290ID0gbmV3IFRIUkVFLk1hdHJpeDQoKS5jb3B5KHNwYWNlUm9vdC5tYXRyaXhXb3JsZCkuaW52ZXJ0KCk7XG4gIGNvbnN0IHJlbE1hdCA9IG5ldyBUSFJFRS5NYXRyaXg0KCk7XG4gIGNvbnN0IG5vcm1hbE1hdCA9IG5ldyBUSFJFRS5NYXRyaXgzKCk7XG4gIGNvbnN0IHZQb3MgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBjb25zdCB2Tm9ybSA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIGNvbnN0IGNvbCA9IG5ldyBUSFJFRS5Db2xvcigpO1xuXG4gIGxldCB0b3RhbFZlcnRzID0gMDtcbiAgbGV0IHRvdGFsSW5kaWNlcyA9IDA7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbWVzaGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3QgZ2VvID0gbWVzaGVzW2ldLmdlb21ldHJ5O1xuICAgIGNvbnN0IHBvcyA9IGdlby5nZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJyk7XG4gICAgaWYgKCFwb3MpIGNvbnRpbnVlO1xuICAgIHRvdGFsVmVydHMgKz0gcG9zLmNvdW50O1xuICAgIHRvdGFsSW5kaWNlcyArPSBnZW8uaW5kZXggPyBnZW8uaW5kZXguY291bnQgOiBwb3MuY291bnQ7XG4gIH1cbiAgaWYgKHRvdGFsVmVydHMgPT09IDApIHJldHVybiBudWxsO1xuXG4gIGNvbnN0IHBvc2l0aW9ucyA9IG5ldyBGbG9hdDMyQXJyYXkodG90YWxWZXJ0cyAqIDMpO1xuICBjb25zdCBub3JtYWxzID0gbmV3IEZsb2F0MzJBcnJheSh0b3RhbFZlcnRzICogMyk7XG4gIGNvbnN0IGNvbG9ycyA9IG5ldyBGbG9hdDMyQXJyYXkodG90YWxWZXJ0cyAqIDMpO1xuICBjb25zdCBpbmRpY2VzID0gdG90YWxWZXJ0cyA+IDY1NTM1ID8gbmV3IFVpbnQzMkFycmF5KHRvdGFsSW5kaWNlcykgOiBuZXcgVWludDE2QXJyYXkodG90YWxJbmRpY2VzKTtcblxuICBsZXQgdk9mZnNldCA9IDA7XG4gIGxldCBpT2Zmc2V0ID0gMDtcblxuICBmb3IgKGxldCBtSWR4ID0gMDsgbUlkeCA8IG1lc2hlcy5sZW5ndGg7IG1JZHgrKykge1xuICAgIGNvbnN0IG1lc2ggPSBtZXNoZXNbbUlkeF07XG4gICAgY29uc3QgZ2VvID0gbWVzaC5nZW9tZXRyeTtcbiAgICBjb25zdCBwb3MgPSBnZW8uZ2V0QXR0cmlidXRlKCdwb3NpdGlvbicpO1xuICAgIGlmICghcG9zKSBjb250aW51ZTtcbiAgICBjb25zdCBub3JtID0gZ2VvLmdldEF0dHJpYnV0ZSgnbm9ybWFsJyk7XG5cbiAgICByZWxNYXQubXVsdGlwbHlNYXRyaWNlcyhpbnZSb290LCBtZXNoLm1hdHJpeFdvcmxkKTtcbiAgICBub3JtYWxNYXQuZ2V0Tm9ybWFsTWF0cml4KHJlbE1hdCk7XG5cbiAgICAvLyBFeHRyYWN0IGZsYXQgY29sb3IgZnJvbSBNZXNoU3RhbmRhcmRNYXRlcmlhbCAvIE1lc2hUb29uTWF0ZXJpYWxcbiAgICBjb25zdCByYXdNYXQgPSBBcnJheS5pc0FycmF5KG1lc2gubWF0ZXJpYWwpID8gbWVzaC5tYXRlcmlhbFswXSA6IG1lc2gubWF0ZXJpYWw7XG4gICAgY29uc3Qgc3RkID0gcmF3TWF0IGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsIHwgdW5kZWZpbmVkO1xuICAgIGlmIChzdGQ/LmNvbG9yKSB7XG4gICAgICBjb2wuY29weShzdGQuY29sb3IpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb2wuc2V0SGV4KDB4ZmZmZmZmKTtcbiAgICB9XG4gICAgaWYgKHN0ZD8uZW1pc3NpdmUgJiYgc3RkLmVtaXNzaXZlLmdldEhleCgpICE9PSAwKSB7XG4gICAgICAvLyBTbGlnaHRseSBsaWZ0IGVtaXNzaXZlIGFjY2VudCBjb2xvcnMgKGUuZy4gZ29sZC9saW1lL2V5ZS1zaGluZSkgc28gdGhleSBzdGF5IHZpYnJhbnRcbiAgICAgIGNvbC5yID0gTWF0aC5taW4oMSwgY29sLnIgKyBzdGQuZW1pc3NpdmUuciAqIDAuNDUpO1xuICAgICAgY29sLmcgPSBNYXRoLm1pbigxLCBjb2wuZyArIHN0ZC5lbWlzc2l2ZS5nICogMC40NSk7XG4gICAgICBjb2wuYiA9IE1hdGgubWluKDEsIGNvbC5iICsgc3RkLmVtaXNzaXZlLmIgKiAwLjQ1KTtcbiAgICB9XG5cbiAgICBjb25zdCBjb3VudCA9IHBvcy5jb3VudDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIHZQb3MuZnJvbUJ1ZmZlckF0dHJpYnV0ZShwb3MsIGkpLmFwcGx5TWF0cml4NChyZWxNYXQpO1xuICAgICAgY29uc3QgbzMgPSAodk9mZnNldCArIGkpICogMztcbiAgICAgIHBvc2l0aW9uc1tvM10gPSB2UG9zLng7XG4gICAgICBwb3NpdGlvbnNbbzMgKyAxXSA9IHZQb3MueTtcbiAgICAgIHBvc2l0aW9uc1tvMyArIDJdID0gdlBvcy56O1xuXG4gICAgICBpZiAobm9ybSkge1xuICAgICAgICB2Tm9ybS5mcm9tQnVmZmVyQXR0cmlidXRlKG5vcm0sIGkpLmFwcGx5TWF0cml4Myhub3JtYWxNYXQpLm5vcm1hbGl6ZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdk5vcm0uc2V0KDAsIDEsIDApO1xuICAgICAgfVxuICAgICAgbm9ybWFsc1tvM10gPSB2Tm9ybS54O1xuICAgICAgbm9ybWFsc1tvMyArIDFdID0gdk5vcm0ueTtcbiAgICAgIG5vcm1hbHNbbzMgKyAyXSA9IHZOb3JtLno7XG5cbiAgICAgIGNvbG9yc1tvM10gPSBjb2wucjtcbiAgICAgIGNvbG9yc1tvMyArIDFdID0gY29sLmc7XG4gICAgICBjb2xvcnNbbzMgKyAyXSA9IGNvbC5iO1xuICAgIH1cblxuICAgIGlmIChnZW8uaW5kZXgpIHtcbiAgICAgIGNvbnN0IGlkeEF0dHIgPSBnZW8uaW5kZXg7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGlkeEF0dHIuY291bnQ7IGkrKykge1xuICAgICAgICBpbmRpY2VzW2lPZmZzZXQrK10gPSBpZHhBdHRyLmdldFgoaSkgKyB2T2Zmc2V0O1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgICAgaW5kaWNlc1tpT2Zmc2V0KytdID0gdk9mZnNldCArIGk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdk9mZnNldCArPSBjb3VudDtcbiAgfVxuXG4gIGNvbnN0IG1lcmdlZCA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICBtZXJnZWQuc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUocG9zaXRpb25zLCAzKSk7XG4gIG1lcmdlZC5zZXRBdHRyaWJ1dGUoJ25vcm1hbCcsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUobm9ybWFscywgMykpO1xuICBtZXJnZWQuc2V0QXR0cmlidXRlKCdjb2xvcicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUoY29sb3JzLCAzKSk7XG4gIG1lcmdlZC5zZXRJbmRleChuZXcgVEhSRUUuQnVmZmVyQXR0cmlidXRlKGluZGljZXMsIDEpKTtcbiAgbWVyZ2VkLmNvbXB1dGVCb3VuZGluZ0JveCgpO1xuICBtZXJnZWQuY29tcHV0ZUJvdW5kaW5nU3BoZXJlKCk7XG4gIHJldHVybiBtZXJnZWQ7XG59XG5cbmludGVyZmFjZSBDbG91ZERlZiB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB6OiBudW1iZXI7XG4gIHNjYWxlOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbGFnRGVmIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHo6IG51bWJlcjtcbiAgcm90WjogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFdvcmxkSGFuZGxlcyB7XG4gIGdyYWRpZW50TWFwOiBUSFJFRS5EYXRhVGV4dHVyZTtcbiAgZmluaXNoVGFwZTogVEhSRUUuTWVzaDtcbiAgZmluZE5lYXJlc3RIb2xkKHg6IG51bWJlciwgeTogbnVtYmVyLCBtYXhEaXN0OiBudW1iZXIsIG91dDogVEhSRUUuVmVjdG9yMyk6IGJvb2xlYW47XG4gIHVwZGF0ZVN1bkZvY3VzKGZvY3VzWTogbnVtYmVyKTogdm9pZDtcbiAgdXBkYXRlKGR0OiBudW1iZXIsIGVsYXBzZWQ6IG51bWJlcik6IHZvaWQ7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBidWlsZFdvcmxkKFxuICBzY2VuZTogVEhSRUUuU2NlbmUsXG4gIGxvYWRlcjogR0xURkxvYWRlcixcbiAgdGV4TG9hZGVyOiBUSFJFRS5UZXh0dXJlTG9hZGVyLFxuKTogUHJvbWlzZTxXb3JsZEhhbmRsZXM+IHtcbiAgY29uc3QgZ3JhZGllbnRNYXAgPSBjcmVhdGVUb29uR3JhZGllbnRNYXAoKTtcbiAgY29uc3QgZHVtbXkgPSBuZXcgVEhSRUUuT2JqZWN0M0QoKTtcbiAgY29uc3QgdG1wQ29sb3IgPSBuZXcgVEhSRUUuQ29sb3IoKTtcblxuICAvLyAtLS0tIFN1bm55IEFuaW1lIFNreSBEb21lIC0tLS1cbiAgY29uc3Qgc2t5R2VvID0gbmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KDMyMCwgMTYsIDEyKTtcbiAgY29uc3Qgc2t5TWF0ID0gbmV3IFRIUkVFLlNoYWRlck1hdGVyaWFsKHtcbiAgICBzaWRlOiBUSFJFRS5CYWNrU2lkZSxcbiAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB1bmlmb3Jtczoge1xuICAgICAgdG9wQ29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcigweDAyODRjNykgfSxcbiAgICAgIG1pZENvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoMHgzOGJkZjgpIH0sXG4gICAgICBob3Jpem9uQ29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcigweGUwZjdmZikgfSxcbiAgICAgIGdyb3VuZENvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoMHg3ZGQzZmMpIH0sXG4gICAgfSxcbiAgICB2ZXJ0ZXhTaGFkZXI6IGBcbiAgICAgIHZhcnlpbmcgdmVjMyB2V29ybGRQb3M7XG4gICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgIHZlYzQgd3AgPSBtb2RlbE1hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgIHZXb3JsZFBvcyA9IHdwLnh5ejtcbiAgICAgICAgZ2xfUG9zaXRpb24gPSBwcm9qZWN0aW9uTWF0cml4ICogdmlld01hdHJpeCAqIHdwO1xuICAgICAgfVxuICAgIGAsXG4gICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgIHVuaWZvcm0gdmVjMyB0b3BDb2xvcjtcbiAgICAgIHVuaWZvcm0gdmVjMyBtaWRDb2xvcjtcbiAgICAgIHVuaWZvcm0gdmVjMyBob3Jpem9uQ29sb3I7XG4gICAgICB1bmlmb3JtIHZlYzMgZ3JvdW5kQ29sb3I7XG4gICAgICB2YXJ5aW5nIHZlYzMgdldvcmxkUG9zO1xuICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICB2ZWMzIGRpciA9IG5vcm1hbGl6ZSh2V29ybGRQb3MpO1xuICAgICAgICBmbG9hdCBoID0gZGlyLnk7XG4gICAgICAgIHZlYzMgY29sO1xuICAgICAgICBpZiAoaCA+PSAwLjApIHtcbiAgICAgICAgICBmbG9hdCB0MSA9IHNtb290aHN0ZXAoMC4wLCAwLjI4LCBoKTtcbiAgICAgICAgICBmbG9hdCB0MiA9IHNtb290aHN0ZXAoMC4yMiwgMC44NSwgaCk7XG4gICAgICAgICAgY29sID0gbWl4KGhvcml6b25Db2xvciwgbWlkQ29sb3IsIHQxKTtcbiAgICAgICAgICBjb2wgPSBtaXgoY29sLCB0b3BDb2xvciwgdDIpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbCA9IG1peChob3Jpem9uQ29sb3IsIGdyb3VuZENvbG9yLCBzbW9vdGhzdGVwKDAuMCwgLTAuMzUsIGgpKTtcbiAgICAgICAgfVxuICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KGNvbCwgMS4wKTtcbiAgICAgIH1cbiAgICBgLFxuICB9KTtcbiAgY29uc3Qgc2t5TWVzaCA9IG5ldyBUSFJFRS5NZXNoKHNreUdlbywgc2t5TWF0KTtcbiAgc2t5TWVzaC5tYXRyaXhBdXRvVXBkYXRlID0gZmFsc2U7XG4gIHNreU1lc2gudXBkYXRlTWF0cml4KCk7XG4gIHNjZW5lLmFkZChza3lNZXNoKTtcblxuICAvLyBCcmlnaHQgYWlyeSBhdG1vc3BoZXJpYyBmb2cgbWF0Y2hpbmcgaG9yaXpvblxuICBzY2VuZS5mb2cgPSBuZXcgVEhSRUUuRm9nKDB4YmNlOGZmLCA5NSwgMjkwKTtcblxuICAvLyAtLS0tIExpZ2h0aW5nIChTaW5nbGUgc2hhZG93LWNhc3Rpbmcgc3VuICsgSGVtaXNwaGVyZUxpZ2h0IGZvciBmYXN0IGZyYWdtZW50IHNoYWRpbmcpIC0tLS1cbiAgY29uc3QgaGVtaSA9IG5ldyBUSFJFRS5IZW1pc3BoZXJlTGlnaHQoMHhlZWY5ZmYsIDB4N2NiMzQyLCAxLjY1KTtcbiAgc2NlbmUuYWRkKGhlbWkpO1xuXG4gIGNvbnN0IHN1biA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KDB4ZmZmOGU3LCAyLjI1KTtcbiAgc3VuLnBvc2l0aW9uLnNldCgxNCwgMjAsIDIyKTtcbiAgc3VuLmNhc3RTaGFkb3cgPSB0cnVlO1xuICBzdW4uc2hhZG93Lm1hcFNpemUuc2V0KDUxMiwgNTEyKTtcbiAgc3VuLnNoYWRvdy5jYW1lcmEubmVhciA9IDI7XG4gIHN1bi5zaGFkb3cuY2FtZXJhLmZhciA9IDYwO1xuICBzdW4uc2hhZG93LmNhbWVyYS5sZWZ0ID0gLTkuMDtcbiAgc3VuLnNoYWRvdy5jYW1lcmEucmlnaHQgPSA5LjA7XG4gIHN1bi5zaGFkb3cuY2FtZXJhLnRvcCA9IDExO1xuICBzdW4uc2hhZG93LmNhbWVyYS5ib3R0b20gPSAtOTtcbiAgc3VuLnNoYWRvdy5iaWFzID0gLTAuMDAwODtcbiAgc2NlbmUuYWRkKHN1bik7XG4gIHNjZW5lLmFkZChzdW4udGFyZ2V0KTtcblxuICAvLyAtLS0tIExvYWQgVGlsZWFibGUgQ2xpZmYgUm9jayBUZXh0dXJlIC0tLS1cbiAgY29uc3QgY2xpZmZUZXggPSBhd2FpdCB0ZXhMb2FkZXIubG9hZEFzeW5jKCdhc3NldHMvdGV4dHVyZXMvY2xpZmZfcm9jay5wbmcnKTtcbiAgY2xpZmZUZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICBjbGlmZlRleC53cmFwUyA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICBjbGlmZlRleC53cmFwVCA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICBjbGlmZlRleC5taW5GaWx0ZXIgPSBUSFJFRS5MaW5lYXJNaXBtYXBOZWFyZXN0RmlsdGVyO1xuICBjbGlmZlRleC5yZXBlYXQuc2V0KDIuNCwgMTcuMCk7XG5cbiAgY29uc3QgY2xpZmZNYXQgPSBuZXcgVEhSRUUuTWVzaFRvb25NYXRlcmlhbCh7XG4gICAgbWFwOiBjbGlmZlRleCxcbiAgICBjb2xvcjogbmV3IFRIUkVFLkNvbG9yKDB4ZmZmNGUwKSxcbiAgICBncmFkaWVudE1hcCxcbiAgfSk7XG5cbiAgY29uc3QgY2xpZmZTaWRlVGV4ID0gY2xpZmZUZXguY2xvbmUoKTtcbiAgY2xpZmZTaWRlVGV4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgY2xpZmZTaWRlVGV4Lm1pbkZpbHRlciA9IFRIUkVFLkxpbmVhck1pcG1hcE5lYXJlc3RGaWx0ZXI7XG4gIGNsaWZmU2lkZVRleC5yZXBlYXQuc2V0KDEuNSwgMTcuMCk7XG4gIGNvbnN0IGNsaWZmU2lkZU1hdCA9IG5ldyBUSFJFRS5NZXNoVG9vbk1hdGVyaWFsKHtcbiAgICBtYXA6IGNsaWZmU2lkZVRleCxcbiAgICBjb2xvcjogbmV3IFRIUkVFLkNvbG9yKDB4ZGNjMjllKSxcbiAgICBncmFkaWVudE1hcCxcbiAgfSk7XG5cbiAgLy8gLS0tLSBNYWluIEJvdW5kZWQgVmVydGljYWwgQ2xpZmYgV2FsbCAtLS0tXG4gIGNvbnN0IHdhbGxIID0gQ0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFQgKyAxMjtcbiAgY29uc3Qgd2FsbERlcHRoID0gMTQ7XG4gIGNvbnN0IHdhbGxHZW8gPSBuZXcgVEhSRUUuQm94R2VvbWV0cnkoQ0xJRkZfQ09OU1RBTlRTLldBTExfV0lEVEgsIHdhbGxILCB3YWxsRGVwdGgpO1xuICBjb25zdCB3YWxsTWVzaCA9IG5ldyBUSFJFRS5NZXNoKHdhbGxHZW8sIGNsaWZmTWF0KTtcbiAgd2FsbE1lc2gucG9zaXRpb24uc2V0KDAsIENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUIC0gd2FsbEggKiAwLjUsIC13YWxsRGVwdGggKiAwLjUpO1xuICB3YWxsTWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgd2FsbE1lc2guY2FzdFNoYWRvdyA9IGZhbHNlO1xuICB3YWxsTWVzaC5tYXRyaXhBdXRvVXBkYXRlID0gZmFsc2U7XG4gIHdhbGxNZXNoLnVwZGF0ZU1hdHJpeCgpO1xuICBzY2VuZS5hZGQod2FsbE1lc2gpO1xuXG4gIC8vIEZsYW5raW5nIHNpZGUgY2xpZmYgYnV0dHJlc3NlcyAodmlzdWFsIGJvdW5kYXJpZXMgYXQgeCA9ICsvLSA1LjgpXG4gIGNvbnN0IGJ1dHRyZXNzR2VvID0gbmV3IFRIUkVFLkJveEdlb21ldHJ5KDMuOCwgd2FsbEggKyAxLjIsIHdhbGxEZXB0aCArIDEuOCk7XG4gIGNvbnN0IHJhaWxHZW8gPSBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjA2LCAwLjA2LCBDTElGRl9DT05TVEFOVFMuU1VNTUlUX0hFSUdIVCArIDEsIDYpO1xuICBjb25zdCByYWlsTWF0ID0gbmV3IFRIUkVFLk1lc2hUb29uTWF0ZXJpYWwoeyBjb2xvcjogMHhmZjJhODUsIGdyYWRpZW50TWFwIH0pO1xuXG4gIGZvciAoY29uc3Qgc3ggb2YgWy0xLCAxXSkge1xuICAgIGNvbnN0IGJ1dHRyZXNzID0gbmV3IFRIUkVFLk1lc2goYnV0dHJlc3NHZW8sIGNsaWZmU2lkZU1hdCk7XG4gICAgYnV0dHJlc3MucG9zaXRpb24uc2V0KFxuICAgICAgc3ggKiAoQ0xJRkZfQ09OU1RBTlRTLldBTExfV0lEVEggKiAwLjUgKyAxLjYpLFxuICAgICAgQ0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFQgLSB3YWxsSCAqIDAuNSAtIDAuNixcbiAgICAgIC13YWxsRGVwdGggKiAwLjUgKyAwLjUsXG4gICAgKTtcbiAgICBidXR0cmVzcy5yZWNlaXZlU2hhZG93ID0gZmFsc2U7XG4gICAgYnV0dHJlc3MuY2FzdFNoYWRvdyA9IGZhbHNlO1xuICAgIGJ1dHRyZXNzLm1hdHJpeEF1dG9VcGRhdGUgPSBmYWxzZTtcbiAgICBidXR0cmVzcy51cGRhdGVNYXRyaXgoKTtcbiAgICBzY2VuZS5hZGQoYnV0dHJlc3MpO1xuXG4gICAgY29uc3QgcmFpbCA9IG5ldyBUSFJFRS5NZXNoKHJhaWxHZW8sIHJhaWxNYXQpO1xuICAgIHJhaWwucG9zaXRpb24uc2V0KHN4ICogKENMSUZGX0NPTlNUQU5UUy5IQUxGX1BMQVlfV0lEVEggKyAwLjY1KSwgQ0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFQgKiAwLjUsIDAuMTQpO1xuICAgIHJhaWwubWF0cml4QXV0b1VwZGF0ZSA9IGZhbHNlO1xuICAgIHJhaWwudXBkYXRlTWF0cml4KCk7XG4gICAgc2NlbmUuYWRkKHJhaWwpO1xuICB9XG5cbiAgLy8gLS0tLSBTdGFydGluZyBCYXNlIFBsYXRmb3JtICh5ID0gMCkgLS0tLVxuICBjb25zdCBncmFzc01hdCA9IG5ldyBUSFJFRS5NZXNoVG9vbk1hdGVyaWFsKHsgY29sb3I6IDB4NGFkZTgwLCBncmFkaWVudE1hcCB9KTtcbiAgY29uc3QgZ3Jhc3NEYXJrTWF0ID0gbmV3IFRIUkVFLk1lc2hUb29uTWF0ZXJpYWwoeyBjb2xvcjogMHgyMmM1NWUsIGdyYWRpZW50TWFwIH0pO1xuICBjb25zdCB3b29kTWF0ID0gbmV3IFRIUkVFLk1lc2hUb29uTWF0ZXJpYWwoeyBjb2xvcjogMHhlNmE4NjgsIGdyYWRpZW50TWFwIH0pO1xuXG4gIGNvbnN0IGJhc2VQbGF0Zm9ybSA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxMi40LCAxLjIsIDUuMCksIGdyYXNzTWF0KTtcbiAgYmFzZVBsYXRmb3JtLnBvc2l0aW9uLnNldCgwLCAtMC42LCAyLjQpO1xuICBiYXNlUGxhdGZvcm0ucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gIGJhc2VQbGF0Zm9ybS5tYXRyaXhBdXRvVXBkYXRlID0gZmFsc2U7XG4gIGJhc2VQbGF0Zm9ybS51cGRhdGVNYXRyaXgoKTtcbiAgc2NlbmUuYWRkKGJhc2VQbGF0Zm9ybSk7XG5cbiAgY29uc3Qgc3RhcnREZWNrID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDguNiwgMC4yNSwgMi4yKSwgd29vZE1hdCk7XG4gIHN0YXJ0RGVjay5wb3NpdGlvbi5zZXQoMCwgMC4wNSwgMS4yKTtcbiAgc3RhcnREZWNrLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICBzdGFydERlY2subWF0cml4QXV0b1VwZGF0ZSA9IGZhbHNlO1xuICBzdGFydERlY2sudXBkYXRlTWF0cml4KCk7XG4gIHNjZW5lLmFkZChzdGFydERlY2spO1xuXG4gIC8vIC0tLS0gQ29sb3JmdWwgM0QgQ2xpbWJpbmcgSG9sZHMgKFNpbmdsZSBJbnN0YW5jZWRNZXNoID0gMSBEcmF3IENhbGwsIG5vIHNoYWRvdyBzYW1wbGluZykgLS0tLVxuICBjb25zdCBob2xkQ29sb3JzID0gWzB4ZmYyYTg1LCAweDAwZDRmZiwgMHhmZmQ0MjYsIDB4YTZmNzJlLCAweGZmN2IyOV07XG4gIGNvbnN0IGhvbGRHZW8gPSBuZXcgVEhSRUUuRG9kZWNhaGVkcm9uR2VvbWV0cnkoMC4yMiwgMCk7XG4gIGNvbnN0IGhvbGRNYXQgPSBuZXcgVEhSRUUuTWVzaFRvb25NYXRlcmlhbCh7IGNvbG9yOiAweGZmZmZmZiwgZ3JhZGllbnRNYXAgfSk7XG5cbiAgbGV0IHNlZWQgPSAxMzM3O1xuICBjb25zdCByYW5kID0gKCkgPT4ge1xuICAgIHNlZWQgPSAoc2VlZCAqIDE2ODA3KSAlIDIxNDc0ODM2NDc7XG4gICAgcmV0dXJuIChzZWVkIC0gMSkgLyAyMTQ3NDgzNjQ2O1xuICB9O1xuXG4gIGNvbnN0IGhvbGRUcmFuc2Zvcm1zOiBBcnJheTx7XG4gICAgeDogbnVtYmVyO1xuICAgIHk6IG51bWJlcjtcbiAgICB6OiBudW1iZXI7XG4gICAgc3g6IG51bWJlcjtcbiAgICBzeTogbnVtYmVyO1xuICAgIHJ6OiBudW1iZXI7XG4gICAgY29sb3JIZXg6IG51bWJlcjtcbiAgfT4gPSBbXTtcblxuICBmb3IgKGxldCB5ID0gMC44NTsgeSA8IENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUIC0gMC42OyB5ICs9IDAuODIpIHtcbiAgICBjb25zdCBjb3VudCA9IDQgKyBNYXRoLmZsb29yKHJhbmQoKSAqIDIpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgLy8gU3ByZWFkIGhvbGRzIGV2ZW5seSBhY3Jvc3MgbGFuZXMgd2l0aCBuYXR1cmFsIGppdHRlciBzbyBjbGltYmVycyBhbHdheXMgaGF2ZSByZWFjaGFibGUgaG9sZHNcbiAgICAgIGNvbnN0IGxhbmVUID0gKGkgKyAwLjE1ICsgcmFuZCgpICogMC43KSAvIGNvdW50O1xuICAgICAgY29uc3QgaHggPSAobGFuZVQgKiAyIC0gMSkgKiBDTElGRl9DT05TVEFOVFMuSEFMRl9QTEFZX1dJRFRIO1xuICAgICAgY29uc3QgaHkgPSB5ICsgKHJhbmQoKSAtIDAuNSkgKiAwLjM2O1xuICAgICAgaG9sZFRyYW5zZm9ybXMucHVzaCh7XG4gICAgICAgIHg6IGh4LFxuICAgICAgICB5OiBoeSxcbiAgICAgICAgejogMC4wNixcbiAgICAgICAgc3g6IDEuMDUgKyByYW5kKCkgKiAwLjQ1LFxuICAgICAgICBzeTogMC42MiArIHJhbmQoKSAqIDAuMzgsXG4gICAgICAgIHJ6OiAocmFuZCgpIC0gMC41KSAqIDEuMSxcbiAgICAgICAgY29sb3JIZXg6IGhvbGRDb2xvcnNbTWF0aC5mbG9vcihyYW5kKCkgKiBob2xkQ29sb3JzLmxlbmd0aCldLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgLy8gU3BhdGlhbCBZIGJ1Y2tldHMgKDFtIHBlciBidWNrZXQpIGZvciBPKDEpIHplcm8tYWxsb2NhdGlvbiBuZWFyZXN0LWhvbGQgbG9va3Vwc1xuICBjb25zdCBob2xkQnVja2V0Q291bnQgPSBNYXRoLmNlaWwoQ0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFQpICsgMjtcbiAgY29uc3QgaG9sZEJ1Y2tldHM6IEFycmF5PEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHo6IG51bWJlciB9Pj4gPSBBcnJheS5mcm9tKFxuICAgIHsgbGVuZ3RoOiBob2xkQnVja2V0Q291bnQgfSxcbiAgICAoKSA9PiBbXSxcbiAgKTtcblxuICBjb25zdCBob2xkc0luc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKGhvbGRHZW8sIGhvbGRNYXQsIGhvbGRUcmFuc2Zvcm1zLmxlbmd0aCk7XG4gIGhvbGRzSW5zdGFuY2VkLmNhc3RTaGFkb3cgPSBmYWxzZTtcbiAgaG9sZHNJbnN0YW5jZWQucmVjZWl2ZVNoYWRvdyA9IGZhbHNlO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGhvbGRUcmFuc2Zvcm1zLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3QgaCA9IGhvbGRUcmFuc2Zvcm1zW2ldO1xuICAgIGR1bW15LnBvc2l0aW9uLnNldChoLngsIGgueSwgaC56KTtcbiAgICBkdW1teS5yb3RhdGlvbi5zZXQoMCwgMCwgaC5yeik7XG4gICAgZHVtbXkuc2NhbGUuc2V0KGguc3gsIGguc3ksIDAuNTUpO1xuICAgIGR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgIGhvbGRzSW5zdGFuY2VkLnNldE1hdHJpeEF0KGksIGR1bW15Lm1hdHJpeCk7XG4gICAgdG1wQ29sb3Iuc2V0SGV4KGguY29sb3JIZXgpO1xuICAgIGhvbGRzSW5zdGFuY2VkLnNldENvbG9yQXQoaSwgdG1wQ29sb3IpO1xuXG4gICAgY29uc3QgYklkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKGhvbGRCdWNrZXRDb3VudCAtIDEsIE1hdGguZmxvb3IoaC55KSkpO1xuICAgIGhvbGRCdWNrZXRzW2JJZHhdLnB1c2goeyB4OiBoLngsIHk6IGgueSwgejogaC56ICsgMC4wNDUgfSk7XG4gIH1cbiAgaG9sZHNJbnN0YW5jZWQuaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICBpZiAoaG9sZHNJbnN0YW5jZWQuaW5zdGFuY2VDb2xvcikgaG9sZHNJbnN0YW5jZWQuaW5zdGFuY2VDb2xvci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gIGhvbGRzSW5zdGFuY2VkLm1hdHJpeEF1dG9VcGRhdGUgPSBmYWxzZTtcbiAgaG9sZHNJbnN0YW5jZWQudXBkYXRlTWF0cml4KCk7XG4gIHNjZW5lLmFkZChob2xkc0luc3RhbmNlZCk7XG5cbiAgLy8gLS0tLSBBbHRpdHVkZSBNaWxlc3RvbmUgTWFya2VycyBldmVyeSAxMG0gKEluc3RhbmNlZDogMyBEcmF3IENhbGxzIHRvdGFsISkgLS0tLVxuICBjb25zdCBtaWxlc3RvbmVzID0gWzEwLCAyMCwgMzAsIDQwLCA1MCwgNjAsIDcwLCA4MF07XG4gIGNvbnN0IGxpbmVHZW8gPSBuZXcgVEhSRUUuQm94R2VvbWV0cnkoQ0xJRkZfQ09OU1RBTlRTLkhBTEZfUExBWV9XSURUSCAqIDIgKyAxLjAsIDAuMSwgMC4wNik7XG4gIGNvbnN0IGxpbmVNYXQgPSBuZXcgVEhSRUUuTWVzaFRvb25NYXRlcmlhbCh7XG4gICAgY29sb3I6IDB4ZmZmZmZmLFxuICAgIGVtaXNzaXZlOiAweDM4YmRmOCxcbiAgICBlbWlzc2l2ZUludGVuc2l0eTogMC4yNSxcbiAgICBncmFkaWVudE1hcCxcbiAgfSk7XG4gIGNvbnN0IHN0cmlwZXNJbnN0YW5jZWQgPSBuZXcgVEhSRUUuSW5zdGFuY2VkTWVzaChsaW5lR2VvLCBsaW5lTWF0LCBtaWxlc3RvbmVzLmxlbmd0aCk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbWlsZXN0b25lcy5sZW5ndGg7IGkrKykge1xuICAgIGR1bW15LnBvc2l0aW9uLnNldCgwLCBtaWxlc3RvbmVzW2ldLCAwLjA1KTtcbiAgICBkdW1teS5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgZHVtbXkuc2NhbGUuc2V0KDEsIDEsIDEpO1xuICAgIGR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgIHN0cmlwZXNJbnN0YW5jZWQuc2V0TWF0cml4QXQoaSwgZHVtbXkubWF0cml4KTtcbiAgfVxuICBzdHJpcGVzSW5zdGFuY2VkLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgc3RyaXBlc0luc3RhbmNlZC5tYXRyaXhBdXRvVXBkYXRlID0gZmFsc2U7XG4gIHN0cmlwZXNJbnN0YW5jZWQudXBkYXRlTWF0cml4KCk7XG4gIHNjZW5lLmFkZChzdHJpcGVzSW5zdGFuY2VkKTtcblxuICBjb25zdCBwb2xlR2VvID0gbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC4wNCwgMC4wNCwgMS4yLCA2KTtcbiAgY29uc3QgcG9sZU1hdCA9IG5ldyBUSFJFRS5NZXNoVG9vbk1hdGVyaWFsKHsgY29sb3I6IDB4ZmZmZmZmLCBncmFkaWVudE1hcCB9KTtcbiAgY29uc3QgcG9sZXNJbnN0YW5jZWQgPSBuZXcgVEhSRUUuSW5zdGFuY2VkTWVzaChwb2xlR2VvLCBwb2xlTWF0LCBtaWxlc3RvbmVzLmxlbmd0aCAqIDIpO1xuXG4gIGNvbnN0IGZsYWdHZW8gPSBuZXcgVEhSRUUuQ29uZUdlb21ldHJ5KDAuMjgsIDAuNzIsIDMpO1xuICBjb25zdCBmbGFnTWF0ID0gbmV3IFRIUkVFLk1lc2hUb29uTWF0ZXJpYWwoeyBjb2xvcjogMHhmZmZmZmYsIGdyYWRpZW50TWFwIH0pO1xuICBjb25zdCBmbGFnc0luc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKGZsYWdHZW8sIGZsYWdNYXQsIG1pbGVzdG9uZXMubGVuZ3RoICogMik7XG4gIGZsYWdzSW5zdGFuY2VkLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcblxuICBjb25zdCBmbGFnRGVmczogRmxhZ0RlZltdID0gW107XG4gIGxldCBwZklkeCA9IDA7XG4gIGZvciAobGV0IG0gPSAwOyBtIDwgbWlsZXN0b25lcy5sZW5ndGg7IG0rKykge1xuICAgIGNvbnN0IGggPSBtaWxlc3RvbmVzW21dO1xuICAgIGZvciAoY29uc3Qgc3ggb2YgWy0xLCAxXSkge1xuICAgICAgZHVtbXkucG9zaXRpb24uc2V0KHN4ICogKENMSUZGX0NPTlNUQU5UUy5IQUxGX1BMQVlfV0lEVEggKyAwLjkpLCBoICsgMC4yLCAwLjMpO1xuICAgICAgZHVtbXkucm90YXRpb24uc2V0KDAsIDAsIHN4ICogLTAuNSk7XG4gICAgICBkdW1teS5zY2FsZS5zZXQoMSwgMSwgMSk7XG4gICAgICBkdW1teS51cGRhdGVNYXRyaXgoKTtcbiAgICAgIHBvbGVzSW5zdGFuY2VkLnNldE1hdHJpeEF0KHBmSWR4LCBkdW1teS5tYXRyaXgpO1xuXG4gICAgICBjb25zdCBmeCA9IHN4ICogKENMSUZGX0NPTlNUQU5UUy5IQUxGX1BMQVlfV0lEVEggKyAxLjI1KTtcbiAgICAgIGNvbnN0IGZ5ID0gaCArIDAuNDU7XG4gICAgICBjb25zdCBmeiA9IDAuMzU7XG4gICAgICBjb25zdCBmUm90WiA9IHN4ICogLU1hdGguUEkgKiAwLjU7XG4gICAgICBmbGFnRGVmcy5wdXNoKHsgeDogZngsIHk6IGZ5LCB6OiBmeiwgcm90WjogZlJvdFogfSk7XG5cbiAgICAgIGR1bW15LnBvc2l0aW9uLnNldChmeCwgZnksIGZ6KTtcbiAgICAgIGR1bW15LnJvdGF0aW9uLnNldCgwLCAwLCBmUm90Wik7XG4gICAgICBkdW1teS5zY2FsZS5zZXQoMSwgMSwgMSk7XG4gICAgICBkdW1teS51cGRhdGVNYXRyaXgoKTtcbiAgICAgIGZsYWdzSW5zdGFuY2VkLnNldE1hdHJpeEF0KHBmSWR4LCBkdW1teS5tYXRyaXgpO1xuICAgICAgdG1wQ29sb3Iuc2V0SGV4KGggPT09IDgwID8gMHhmZmQ0MjYgOiAweDAwZDRmZik7XG4gICAgICBmbGFnc0luc3RhbmNlZC5zZXRDb2xvckF0KHBmSWR4LCB0bXBDb2xvcik7XG4gICAgICBwZklkeCsrO1xuICAgIH1cbiAgfVxuICBwb2xlc0luc3RhbmNlZC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gIHBvbGVzSW5zdGFuY2VkLm1hdHJpeEF1dG9VcGRhdGUgPSBmYWxzZTtcbiAgcG9sZXNJbnN0YW5jZWQudXBkYXRlTWF0cml4KCk7XG4gIHNjZW5lLmFkZChwb2xlc0luc3RhbmNlZCk7XG5cbiAgZmxhZ3NJbnN0YW5jZWQuaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICBpZiAoZmxhZ3NJbnN0YW5jZWQuaW5zdGFuY2VDb2xvcikgZmxhZ3NJbnN0YW5jZWQuaW5zdGFuY2VDb2xvci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gIGZsYWdzSW5zdGFuY2VkLm1hdHJpeEF1dG9VcGRhdGUgPSBmYWxzZTtcbiAgZmxhZ3NJbnN0YW5jZWQudXBkYXRlTWF0cml4KCk7XG4gIHNjZW5lLmFkZChmbGFnc0luc3RhbmNlZCk7XG5cbiAgLy8gLS0tLSBTdW1taXQgR3Jhc3N5IFRlcnJhY2UgJiBDZWxlYnJhdG9yeSBBcmNoICh5ID0gOTAuMG0pIC0tLS1cbiAgY29uc3Qgc3VtbWl0VG9wID0gbmV3IFRIUkVFLk1lc2goXG4gICAgbmV3IFRIUkVFLkJveEdlb21ldHJ5KENMSUZGX0NPTlNUQU5UUy5XQUxMX1dJRFRIICsgNC40LCAwLjY1LCB3YWxsRGVwdGggKyAwLjgpLFxuICAgIGdyYXNzTWF0LFxuICApO1xuICBzdW1taXRUb3AucG9zaXRpb24uc2V0KDAsIENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUICsgMC4xLCAtd2FsbERlcHRoICogMC41KTtcbiAgc3VtbWl0VG9wLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICBzdW1taXRUb3AubWF0cml4QXV0b1VwZGF0ZSA9IGZhbHNlO1xuICBzdW1taXRUb3AudXBkYXRlTWF0cml4KCk7XG4gIHNjZW5lLmFkZChzdW1taXRUb3ApO1xuXG4gIC8vIERlY29yYXRpdmUgc3VubGl0IGJ1c2hlcyBvbiBzdW1taXQgZWRnZXMgKFNpbmdsZSBJbnN0YW5jZWRNZXNoKVxuICBjb25zdCBidXNoR2VvID0gbmV3IFRIUkVFLkRvZGVjYWhlZHJvbkdlb21ldHJ5KDAuNTUsIDEpO1xuICBjb25zdCBidXNoZXNJbnN0YW5jZWQgPSBuZXcgVEhSRUUuSW5zdGFuY2VkTWVzaChidXNoR2VvLCBncmFzc0RhcmtNYXQsIDgpO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgIGNvbnN0IGJ4ID0gKGkgPCA0ID8gLTEgOiAxKSAqICg0LjYgKyAoaSAlIDQpICogMC42NSk7XG4gICAgY29uc3QgYnogPSAtMS4yIC0gKGkgJSA0KSAqIDIuMTtcbiAgICBkdW1teS5wb3NpdGlvbi5zZXQoYngsIENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUICsgMC41NSwgYnopO1xuICAgIGR1bW15LnJvdGF0aW9uLnNldCgwLCBpICogMC43LCAwKTtcbiAgICBkdW1teS5zY2FsZS5zZXQoMS4yLCAwLjg1LCAxLjEpO1xuICAgIGR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgIGJ1c2hlc0luc3RhbmNlZC5zZXRNYXRyaXhBdChpLCBkdW1teS5tYXRyaXgpO1xuICB9XG4gIGJ1c2hlc0luc3RhbmNlZC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gIGJ1c2hlc0luc3RhbmNlZC5tYXRyaXhBdXRvVXBkYXRlID0gZmFsc2U7XG4gIGJ1c2hlc0luc3RhbmNlZC51cGRhdGVNYXRyaXgoKTtcbiAgc2NlbmUuYWRkKGJ1c2hlc0luc3RhbmNlZCk7XG5cbiAgLy8gTG9hZCBTdW1taXQgRmluaXNoIEFyY2ggR0xCIGFuZCBtZXJnZSBpdHMgMTggc3RhdGljIG1lc2hlcyBpbnRvIDEgc2luZ2xlIHZlcnRleC1jb2xvcmVkIG1lc2hcbiAgY29uc3QgYXJjaEdsdGYgPSBhd2FpdCBsb2FkZXIubG9hZEFzeW5jKCdhc3NldHMvbW9kZWxzL3N1bW1pdF9hcmNoLmdsYicpO1xuICBjb25zdCBhcmNoTWVzaGVzOiBUSFJFRS5NZXNoW10gPSBbXTtcbiAgYXJjaEdsdGYuc2NlbmUudHJhdmVyc2UoKGNoaWxkKSA9PiB7XG4gICAgaWYgKChjaGlsZCBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgIGFyY2hNZXNoZXMucHVzaChjaGlsZCBhcyBUSFJFRS5NZXNoKTtcbiAgICB9XG4gIH0pO1xuICBjb25zdCBtZXJnZWRBcmNoR2VvID0gbWVyZ2VNZXNoZXNUb1ZlcnRleENvbG9yR2VvbWV0cnkoYXJjaE1lc2hlcywgYXJjaEdsdGYuc2NlbmUpO1xuICBpZiAobWVyZ2VkQXJjaEdlbykge1xuICAgIGNvbnN0IGFyY2hNYXQgPSBuZXcgVEhSRUUuTWVzaFRvb25NYXRlcmlhbCh7IHZlcnRleENvbG9yczogdHJ1ZSwgZ3JhZGllbnRNYXAgfSk7XG4gICAgY29uc3QgYXJjaE1lc2ggPSBuZXcgVEhSRUUuTWVzaChtZXJnZWRBcmNoR2VvLCBhcmNoTWF0KTtcbiAgICBhcmNoTWVzaC5wb3NpdGlvbi5zZXQoMCwgQ0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFQgKyAwLjM1LCAtMC40NSk7XG4gICAgYXJjaE1lc2guY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgYXJjaE1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgYXJjaE1lc2gubWF0cml4QXV0b1VwZGF0ZSA9IGZhbHNlO1xuICAgIGFyY2hNZXNoLnVwZGF0ZU1hdHJpeCgpO1xuICAgIHNjZW5lLmFkZChhcmNoTWVzaCk7XG4gICAgLy8gRGlzcG9zZSB1bm1lcmdlZCBzb3VyY2UgZ2VvbWV0cmllcy9tYXRlcmlhbHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGFyY2hNZXNoZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGFyY2hNZXNoZXNbaV0uZ2VvbWV0cnkuZGlzcG9zZSgpO1xuICAgICAgY29uc3QgbWF0ID0gYXJjaE1lc2hlc1tpXS5tYXRlcmlhbDtcbiAgICAgIGlmIChBcnJheS5pc0FycmF5KG1hdCkpIG1hdC5mb3JFYWNoKChtKSA9PiBtLmRpc3Bvc2UoKSk7XG4gICAgICBlbHNlIG1hdD8uZGlzcG9zZSgpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBhcmNoR2x0Zi5zY2VuZS5wb3NpdGlvbi5zZXQoMCwgQ0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFQgKyAwLjM1LCAtMC40NSk7XG4gICAgYXJjaEdsdGYuc2NlbmUubWF0cml4QXV0b1VwZGF0ZSA9IGZhbHNlO1xuICAgIGFyY2hHbHRmLnNjZW5lLnVwZGF0ZU1hdHJpeCgpO1xuICAgIHNjZW5lLmFkZChhcmNoR2x0Zi5zY2VuZSk7XG4gIH1cblxuICAvLyBCcmlnaHQgZ29sZCBmaW5pc2ggdGFwZSBzdHJldGNoZWQgYWNyb3NzIHRoZSBhcmNoXG4gIGNvbnN0IGZpbmlzaFRhcGUgPSBuZXcgVEhSRUUuTWVzaChcbiAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkoOS4wLCAwLjI0LCAwLjA1KSxcbiAgICBuZXcgVEhSRUUuTWVzaFRvb25NYXRlcmlhbCh7IGNvbG9yOiAweGZmZDQyNiwgZW1pc3NpdmU6IDB4ZmY5OTAwLCBlbWlzc2l2ZUludGVuc2l0eTogMC4yNSwgZ3JhZGllbnRNYXAgfSksXG4gICk7XG4gIGZpbmlzaFRhcGUucG9zaXRpb24uc2V0KDAsIENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUICsgMS4zNSwgLTAuMzUpO1xuICBmaW5pc2hUYXBlLm1hdHJpeEF1dG9VcGRhdGUgPSBmYWxzZTtcbiAgZmluaXNoVGFwZS51cGRhdGVNYXRyaXgoKTtcbiAgc2NlbmUuYWRkKGZpbmlzaFRhcGUpO1xuXG4gIC8vIC0tLS0gRGlzdGFudCBQYW5vcmFtaWMgQ29hc3RhbCBWYWxsZXksIE9jZWFuICYgRmx1ZmZ5IENsb3VkcyAtLS0tXG4gIGNvbnN0IG9jZWFuID0gbmV3IFRIUkVFLk1lc2goXG4gICAgbmV3IFRIUkVFLkNpcmNsZUdlb21ldHJ5KDI0MCwgMjApLFxuICAgIG5ldyBUSFJFRS5NZXNoVG9vbk1hdGVyaWFsKHsgY29sb3I6IDB4MGVhNWU5LCBncmFkaWVudE1hcCB9KSxcbiAgKTtcbiAgb2NlYW4ucm90YXRpb24ueCA9IC1NYXRoLlBJICogMC41O1xuICBvY2Vhbi5wb3NpdGlvbi5zZXQoMCwgLTE0LCAwKTtcbiAgb2NlYW4ubWF0cml4QXV0b1VwZGF0ZSA9IGZhbHNlO1xuICBvY2Vhbi51cGRhdGVNYXRyaXgoKTtcbiAgc2NlbmUuYWRkKG9jZWFuKTtcblxuICAvLyBEaXN0YW50IGVtZXJhbGQgY29hc3RhbCBpc2xhbmRzIChTaW5nbGUgSW5zdGFuY2VkTWVzaClcbiAgY29uc3QgaXNsYW5kUG9zaXRpb25zOiBBcnJheTxbbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgICBbLTQ2LCAtMTMsIDM4LCAyNiwgMThdLFxuICAgIFs1MiwgLTEzLCA0NCwgMzAsIDIyXSxcbiAgICBbLTY4LCAtMTMsIC0zMiwgMzQsIDI4XSxcbiAgICBbNjQsIC0xMywgLTM4LCAzNiwgMjVdLFxuICAgIFs4LCAtMTMsIDc2LCA0MiwgMjBdLFxuICAgIFstMTYsIC0xMywgLTg0LCA0OCwgMzBdLFxuICAgIFszNSwgLTEzLCAtOTAsIDM4LCAyNF0sXG4gIF07XG4gIGNvbnN0IGlzbGFuZEdlbyA9IG5ldyBUSFJFRS5Db25lR2VvbWV0cnkoMSwgMSwgNyk7XG4gIGNvbnN0IGlzbGFuZE1hdCA9IG5ldyBUSFJFRS5NZXNoVG9vbk1hdGVyaWFsKHsgY29sb3I6IDB4MzRkMzk5LCBncmFkaWVudE1hcCB9KTtcbiAgY29uc3QgaXNsYW5kc0luc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKGlzbGFuZEdlbywgaXNsYW5kTWF0LCBpc2xhbmRQb3NpdGlvbnMubGVuZ3RoKTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBpc2xhbmRQb3NpdGlvbnMubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBbaXgsIGl5LCBpeiwgaXIsIGloXSA9IGlzbGFuZFBvc2l0aW9uc1tpXTtcbiAgICBkdW1teS5wb3NpdGlvbi5zZXQoaXgsIGl5ICsgaWggKiAwLjUsIGl6KTtcbiAgICBkdW1teS5yb3RhdGlvbi5zZXQoMCwgaSAqIDAuOSwgMCk7XG4gICAgZHVtbXkuc2NhbGUuc2V0KGlyLCBpaCwgaXIpO1xuICAgIGR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgIGlzbGFuZHNJbnN0YW5jZWQuc2V0TWF0cml4QXQoaSwgZHVtbXkubWF0cml4KTtcbiAgfVxuICBpc2xhbmRzSW5zdGFuY2VkLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgaXNsYW5kc0luc3RhbmNlZC5tYXRyaXhBdXRvVXBkYXRlID0gZmFsc2U7XG4gIGlzbGFuZHNJbnN0YW5jZWQudXBkYXRlTWF0cml4KCk7XG4gIHNjZW5lLmFkZChpc2xhbmRzSW5zdGFuY2VkKTtcblxuICAvLyBTdHlsaXplZCBhbmltZSBmbHVmZnkgM0QgY2xvdWRzIChTaW5nbGUgSW5zdGFuY2VkTWVzaCA9IDEgRHJhdyBDYWxsISlcbiAgY29uc3QgY2xvdWRNYXQgPSBuZXcgVEhSRUUuTWVzaFRvb25NYXRlcmlhbCh7IGNvbG9yOiAweGZmZmZmZiwgZ3JhZGllbnRNYXAgfSk7XG4gIGNvbnN0IGNsb3VkUHVmZkdlbyA9IG5ldyBUSFJFRS5JY29zYWhlZHJvbkdlb21ldHJ5KDEsIDEpO1xuICBjb25zdCBwdWZmT2Zmc2V0czogQXJyYXk8W251bWJlciwgbnVtYmVyLCBudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgIFswLCAwLCAwLCAyLjJdLFxuICAgIFstMS45LCAtMC4zNSwgMC4yLCAxLjU1XSxcbiAgICBbMS45LCAtMC4zLCAtMC4xLCAxLjY1XSxcbiAgICBbLTAuOCwgMC44NSwgLTAuMiwgMS40NV0sXG4gICAgWzAuOTUsIDAuNzUsIDAuMjUsIDEuMzVdLFxuICBdO1xuICBjb25zdCBjbG91ZENvb3JkczogQXJyYXk8W251bWJlciwgbnVtYmVyLCBudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgIFstMjYsIDE4LCAyNCwgMS4zXSxcbiAgICBbMjgsIDI2LCAyMiwgMS41XSxcbiAgICBbLTM0LCAzOCwgLTEyLCAxLjhdLFxuICAgIFszNCwgNDYsIC04LCAxLjZdLFxuICAgIFstMTgsIDU0LCAzNiwgMS40XSxcbiAgICBbMjIsIDYyLCAzMiwgMS43XSxcbiAgICBbMCwgNTgsIC00MiwgMi4wXSxcbiAgICBbLTQ0LCA2OCwgMTIsIDEuNV0sXG4gICAgWzQ2LCA3NCwgMTYsIDEuNl0sXG4gICAgWy0yOCwgODIsIC0xOCwgMS44XSxcbiAgICBbMzAsIDg4LCAyNCwgMS43XSxcbiAgICBbLTIwLCA5NiwgMzQsIDEuNV0sXG4gICAgWzE4LCAxMDIsIC0yOCwgMS44XSxcbiAgICBbMCwgMTA2LCAtNDQsIDIuMF0sXG4gIF07XG5cbiAgY29uc3QgY2xvdWRzOiBDbG91ZERlZltdID0gY2xvdWRDb29yZHMubWFwKChbY3gsIGN5LCBjeiwgY3NdLCBpZHgpID0+ICh7XG4gICAgeDogY3gsXG4gICAgeTogY3ksXG4gICAgejogY3osXG4gICAgc2NhbGU6IGNzLFxuICAgIHNwZWVkOiAwLjQ1ICsgKGlkeCAlIDQpICogMC4xNixcbiAgICBwaGFzZTogaWR4ICogMS4xLFxuICB9KSk7XG5cbiAgY29uc3QgY2xvdWRJbnN0YW5jZWQgPSBuZXcgVEhSRUUuSW5zdGFuY2VkTWVzaChcbiAgICBjbG91ZFB1ZmZHZW8sXG4gICAgY2xvdWRNYXQsXG4gICAgY2xvdWRzLmxlbmd0aCAqIHB1ZmZPZmZzZXRzLmxlbmd0aCxcbiAgKTtcbiAgY2xvdWRJbnN0YW5jZWQuZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICBzY2VuZS5hZGQoY2xvdWRJbnN0YW5jZWQpO1xuXG4gIGNvbnN0IHVwZGF0ZUNsb3VkSW5zdGFuY2VzID0gKGVsYXBzZWQ6IG51bWJlcikgPT4ge1xuICAgIGxldCBpZHggPSAwO1xuICAgIGZvciAobGV0IGNJZHggPSAwOyBjSWR4IDwgY2xvdWRzLmxlbmd0aDsgY0lkeCsrKSB7XG4gICAgICBjb25zdCBjID0gY2xvdWRzW2NJZHhdO1xuICAgICAgY29uc3QgYm9iWSA9IE1hdGguc2luKGVsYXBzZWQgKiAwLjcgKyBjLnBoYXNlKSAqIDAuMzU7XG4gICAgICBmb3IgKGxldCBwSWR4ID0gMDsgcElkeCA8IHB1ZmZPZmZzZXRzLmxlbmd0aDsgcElkeCsrKSB7XG4gICAgICAgIGNvbnN0IFtweCwgcHksIHB6LCBwcl0gPSBwdWZmT2Zmc2V0c1twSWR4XTtcbiAgICAgICAgY29uc3QgcyA9IHByICogYy5zY2FsZTtcbiAgICAgICAgZHVtbXkucG9zaXRpb24uc2V0KGMueCArIHB4ICogYy5zY2FsZSwgYy55ICsgYm9iWSArIHB5ICogYy5zY2FsZSwgYy56ICsgcHogKiBjLnNjYWxlKTtcbiAgICAgICAgZHVtbXkucm90YXRpb24uc2V0KDAsIDAsIDApO1xuICAgICAgICBkdW1teS5zY2FsZS5zZXQocyAqIDEuMiwgcyAqIDAuODIsIHMgKiAwLjk1KTtcbiAgICAgICAgZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICAgIGNsb3VkSW5zdGFuY2VkLnNldE1hdHJpeEF0KGlkeCsrLCBkdW1teS5tYXRyaXgpO1xuICAgICAgfVxuICAgIH1cbiAgICBjbG91ZEluc3RhbmNlZC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gIH07XG4gIHVwZGF0ZUNsb3VkSW5zdGFuY2VzKDApO1xuXG4gIGxldCBsYXN0U3VuRm9jdXNZID0gLTk5OTtcbiAgbGV0IGVudkFuaW1BY2N1bSA9IDA7XG5cbiAgcmV0dXJuIHtcbiAgICBncmFkaWVudE1hcCxcbiAgICBmaW5pc2hUYXBlLFxuICAgIGZpbmROZWFyZXN0SG9sZCh4OiBudW1iZXIsIHk6IG51bWJlciwgbWF4RGlzdDogbnVtYmVyLCBvdXQ6IFRIUkVFLlZlY3RvcjMpOiBib29sZWFuIHtcbiAgICAgIGNvbnN0IG1heERpc3RTcSA9IG1heERpc3QgKiBtYXhEaXN0O1xuICAgICAgY29uc3QgbWluQiA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoeSAtIG1heERpc3QpKTtcbiAgICAgIGNvbnN0IG1heEIgPSBNYXRoLm1pbihob2xkQnVja2V0Q291bnQgLSAxLCBNYXRoLmZsb29yKHkgKyBtYXhEaXN0KSk7XG4gICAgICBsZXQgYmVzdERpc3RTcSA9IG1heERpc3RTcTtcbiAgICAgIGxldCBmb3VuZCA9IGZhbHNlO1xuICAgICAgZm9yIChsZXQgYiA9IG1pbkI7IGIgPD0gbWF4QjsgYisrKSB7XG4gICAgICAgIGNvbnN0IGJ1Y2tldCA9IGhvbGRCdWNrZXRzW2JdO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1Y2tldC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGNvbnN0IGggPSBidWNrZXRbaV07XG4gICAgICAgICAgY29uc3QgZHggPSBoLnggLSB4O1xuICAgICAgICAgIGNvbnN0IGR5ID0gaC55IC0geTtcbiAgICAgICAgICBjb25zdCBkU3EgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgICAgICAgICBpZiAoZFNxIDwgYmVzdERpc3RTcSkge1xuICAgICAgICAgICAgYmVzdERpc3RTcSA9IGRTcTtcbiAgICAgICAgICAgIG91dC5zZXQoaC54LCBoLnksIGgueik7XG4gICAgICAgICAgICBmb3VuZCA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZXR1cm4gZm91bmQ7XG4gICAgfSxcbiAgICB1cGRhdGVTdW5Gb2N1cyhmb2N1c1k6IG51bWJlcikge1xuICAgICAgLy8gU25hcCBzaGFkb3cgbGlnaHQgdGFyZ2V0IGluIDAuNW0gc3RlcHMgdG8gYXZvaWQgc2hhZG93IHNoaW1tZXJpbmcgd2hpbGUga2VlcGluZyBmcnVzdHVtIHRpZ2h0XG4gICAgICBjb25zdCBjbGFtcGVkWSA9IE1hdGgubWF4KDAsIE1hdGgubWluKENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUICsgMiwgZm9jdXNZKSk7XG4gICAgICBpZiAoTWF0aC5hYnMoY2xhbXBlZFkgLSBsYXN0U3VuRm9jdXNZKSA8IDAuNSkgcmV0dXJuO1xuICAgICAgbGFzdFN1bkZvY3VzWSA9IGNsYW1wZWRZO1xuICAgICAgc3VuLnBvc2l0aW9uLnNldCgxNCwgY2xhbXBlZFkgKyAxOCwgMjIpO1xuICAgICAgc3VuLnRhcmdldC5wb3NpdGlvbi5zZXQoMCwgY2xhbXBlZFkgKyAxLjUsIDApO1xuICAgICAgc3VuLnRhcmdldC51cGRhdGVNYXRyaXhXb3JsZCgpO1xuICAgIH0sXG4gICAgdXBkYXRlKGR0OiBudW1iZXIsIGVsYXBzZWQ6IG51bWJlcikge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjbG91ZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgYyA9IGNsb3Vkc1tpXTtcbiAgICAgICAgYy54ICs9IGMuc3BlZWQgKiBkdDtcbiAgICAgICAgaWYgKGMueCA+IDY4KSBjLnggPSAtNjg7XG4gICAgICB9XG4gICAgICAvLyBUaHJvdHRsZSBiYWNrZ3JvdW5kIGNsb3VkICYgZmxhZyBpbnN0YW5jZSBtYXRyaXggdXBsb2FkcyB0byB+MzBIelxuICAgICAgZW52QW5pbUFjY3VtICs9IGR0O1xuICAgICAgaWYgKGVudkFuaW1BY2N1bSA+PSAwLjAzMikge1xuICAgICAgICBlbnZBbmltQWNjdW0gPSAwO1xuICAgICAgICB1cGRhdGVDbG91ZEluc3RhbmNlcyhlbGFwc2VkKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBmbGFnRGVmcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGNvbnN0IGYgPSBmbGFnRGVmc1tpXTtcbiAgICAgICAgICBkdW1teS5wb3NpdGlvbi5zZXQoZi54LCBmLnksIGYueik7XG4gICAgICAgICAgZHVtbXkucm90YXRpb24uc2V0KDAsIE1hdGguc2luKGVsYXBzZWQgKiA1LjIgKyBpKSAqIDAuMjUsIGYucm90Wik7XG4gICAgICAgICAgZHVtbXkuc2NhbGUuc2V0KDEsIDEsIDEpO1xuICAgICAgICAgIGR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgICAgICAgIGZsYWdzSW5zdGFuY2VkLnNldE1hdHJpeEF0KGksIGR1bW15Lm1hdHJpeCk7XG4gICAgICAgIH1cbiAgICAgICAgZmxhZ3NJbnN0YW5jZWQuaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgICAgfVxuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgQ0xJRkZfQ09OU1RBTlRTIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBGaW5hbGVQYXJ0aWNsZSB7XG4gIGFjdGl2ZTogYm9vbGVhbjtcbiAgcHg6IG51bWJlcjtcbiAgcHk6IG51bWJlcjtcbiAgcHo6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgdno6IG51bWJlcjtcbiAgcng6IG51bWJlcjtcbiAgcnk6IG51bWJlcjtcbiAgcno6IG51bWJlcjtcbiAgcnZ4OiBudW1iZXI7XG4gIHJ2eTogbnVtYmVyO1xuICBydno6IG51bWJlcjtcbiAgc2NhbGVYOiBudW1iZXI7XG4gIHNjYWxlWTogbnVtYmVyO1xuICBzY2FsZVo6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGdyYXZpdHk6IG51bWJlcjtcbiAgZHJhZzogbnVtYmVyO1xuICBzd2F5QW1wOiBudW1iZXI7XG4gIHN3YXlGcmVxOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIHR3aW5rbGU6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBTcG90bGlnaHRSaWcge1xuICBwaXZvdDogVEhSRUUuR3JvdXA7XG4gIG1hdDogVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gIGJhc2VZYXc6IG51bWJlcjtcbiAgYmFzZVBpdGNoOiBudW1iZXI7XG4gIHN3ZWVwQW1wOiBudW1iZXI7XG4gIHN3ZWVwRnJlcTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUHVsc2VSaW5nUmlnIHtcbiAgbWVzaDogVEhSRUUuTWVzaDtcbiAgbWF0OiBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcbiAgYWdlOiBudW1iZXI7XG4gIGR1cmF0aW9uOiBudW1iZXI7XG4gIGFjdGl2ZTogYm9vbGVhbjtcbn1cblxuY29uc3QgTUFYX0NPTkZFVFRJID0gMzQwO1xuY29uc3QgTUFYX1NUQVJTID0gMTIwO1xuY29uc3QgTUFYX1NQQVJLTEVTID0gMTUwO1xuY29uc3QgTUFYX1NUUkVBTUVSUyA9IDcyO1xuXG5jb25zdCBDT05DRVJUX1BBTEVUVEUgPSBbXG4gIDB4ZmYyYTg1LCAvLyBWaWJyYW50IG5lb24gcGlua1xuICAweDAwZDRmZiwgLy8gRWxlY3RyaWMgY3lhblxuICAweGZmZDQyNiwgLy8gU3RhZ2UgZ29sZFxuICAweGE2ZjcyZSwgLy8gTmVvbiBsaW1lXG4gIDB4YzA4NGZjLCAvLyBDb25jZXJ0IHZpb2xldFxuICAweGZmNmI5ZCwgLy8gQ29yYWwgcm9zZVxuICAweGZmZmZmZiwgLy8gUHVyZSBzcG90bGlnaHQgd2hpdGVcbiAgMHgzOGJkZjgsIC8vIFNreSBzcGFya2xlXG5dO1xuXG5jb25zdCBTVEFSX1BBTEVUVEUgPSBbMHhmZmQ0MjYsIDB4ZmZmZmZmLCAweGZmNWNhOCwgMHg3ZWYyZmYsIDB4ZmVmMDhhXTtcblxuZnVuY3Rpb24gY3JlYXRlU3RhclNoYXBlR2VvbWV0cnkocG9pbnRzOiBudW1iZXIsIG91dGVyUjogbnVtYmVyLCBpbm5lclI6IG51bWJlcik6IFRIUkVFLlNoYXBlR2VvbWV0cnkge1xuICBjb25zdCBzaGFwZSA9IG5ldyBUSFJFRS5TaGFwZSgpO1xuICBjb25zdCBzdGVwID0gTWF0aC5QSSAvIHBvaW50cztcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBwb2ludHMgKiAyOyBpKyspIHtcbiAgICBjb25zdCByID0gaSAlIDIgPT09IDAgPyBvdXRlclIgOiBpbm5lclI7XG4gICAgY29uc3QgYW5nbGUgPSBpICogc3RlcCAtIE1hdGguUEkgKiAwLjU7XG4gICAgY29uc3QgeCA9IE1hdGguY29zKGFuZ2xlKSAqIHI7XG4gICAgY29uc3QgeSA9IE1hdGguc2luKGFuZ2xlKSAqIHI7XG4gICAgaWYgKGkgPT09IDApIHNoYXBlLm1vdmVUbyh4LCB5KTtcbiAgICBlbHNlIHNoYXBlLmxpbmVUbyh4LCB5KTtcbiAgfVxuICBzaGFwZS5jbG9zZVBhdGgoKTtcbiAgcmV0dXJuIG5ldyBUSFJFRS5TaGFwZUdlb21ldHJ5KHNoYXBlKTtcbn1cblxuZnVuY3Rpb24gY3JlYXRlV2F2eVN0cmVhbWVyR2VvbWV0cnkoKTogVEhSRUUuUGxhbmVHZW9tZXRyeSB7XG4gIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDAuMTMsIDEuMzUsIDEsIDYpO1xuICBjb25zdCBwb3MgPSBnZW8uZ2V0QXR0cmlidXRlKCdwb3NpdGlvbicpO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHBvcy5jb3VudDsgaSsrKSB7XG4gICAgY29uc3QgeSA9IHBvcy5nZXRZKGkpO1xuICAgIGNvbnN0IHQgPSAoeSAvIDEuMzUgKyAwLjUpICogTWF0aC5QSSAqIDIuMjtcbiAgICBwb3Muc2V0WihpLCBNYXRoLnNpbih0KSAqIDAuMTQpO1xuICB9XG4gIHBvcy5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gIGdlby5jb21wdXRlVmVydGV4Tm9ybWFscygpO1xuICByZXR1cm4gZ2VvO1xufVxuXG5mdW5jdGlvbiBjcmVhdGVTcG90bGlnaHRCZWFtVGV4dHVyZSgpOiBUSFJFRS5DYW52YXNUZXh0dXJlIHtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gIGNhbnZhcy53aWR0aCA9IDY0O1xuICBjYW52YXMuaGVpZ2h0ID0gMjU2O1xuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgMCwgMjU2KTtcbiAgZ3JhZC5hZGRDb2xvclN0b3AoMC4wLCAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjcyKScpO1xuICBncmFkLmFkZENvbG9yU3RvcCgwLjI4LCAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjM0KScpO1xuICBncmFkLmFkZENvbG9yU3RvcCgwLjc1LCAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjA4KScpO1xuICBncmFkLmFkZENvbG9yU3RvcCgxLjAsICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMCknKTtcbiAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gIGN0eC5maWxsUmVjdCgwLCAwLCA2NCwgMjU2KTtcblxuICBjb25zdCB0ZXggPSBuZXcgVEhSRUUuQ2FudmFzVGV4dHVyZShjYW52YXMpO1xuICB0ZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICB0ZXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICByZXR1cm4gdGV4O1xufVxuXG5mdW5jdGlvbiBjcmVhdGVTdGFnZUZsb29yVGV4dHVyZSgpOiBUSFJFRS5DYW52YXNUZXh0dXJlIHtcbiAgY29uc3Qgc2l6ZSA9IDI1NjtcbiAgY29uc3QgaGFsZiA9IHNpemUgKiAwLjU7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICBjYW52YXMud2lkdGggPSBzaXplO1xuICBjYW52YXMuaGVpZ2h0ID0gc2l6ZTtcbiAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuICBjdHguY2xlYXJSZWN0KDAsIDAsIHNpemUsIHNpemUpO1xuXG4gIC8vIFNvZnQgcmFkaWFsIG5lb24gc3RhZ2UgZ2xvd1xuICBjb25zdCBiZ0dyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoaGFsZiwgaGFsZiwgOCwgaGFsZiwgaGFsZiwgaGFsZik7XG4gIGJnR3JhZC5hZGRDb2xvclN0b3AoMC4wLCAncmdiYSgyNTUsIDI0NSwgMTgwLCAwLjg1KScpO1xuICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAuMzIsICdyZ2JhKDI1NSwgNDIsIDEzMywgMC40MiknKTtcbiAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLjY4LCAncmdiYSgwLCAyMTIsIDI1NSwgMC4yNCknKTtcbiAgYmdHcmFkLmFkZENvbG9yU3RvcCgxLjAsICdyZ2JhKDAsIDIxMiwgMjU1LCAwLjApJyk7XG4gIGN0eC5maWxsU3R5bGUgPSBiZ0dyYWQ7XG4gIGN0eC5maWxsUmVjdCgwLCAwLCBzaXplLCBzaXplKTtcblxuICAvLyBDcmlzcCBnbG93aW5nIG91dGVyIGNvbmNlcnQgcmluZ3NcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyMTIsIDM4LCAwLjkyKSc7XG4gIGN0eC5saW5lV2lkdGggPSA2O1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5hcmMoaGFsZiwgaGFsZiwgaGFsZiAtIDE0LCAwLCBNYXRoLlBJICogMik7XG4gIGN0eC5zdHJva2UoKTtcblxuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgwLCAyMTIsIDI1NSwgMC44NSknO1xuICBjdHgubGluZVdpZHRoID0gMy41O1xuICBjdHguc2V0TGluZURhc2goWzE0LCAxMF0pO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5hcmMoaGFsZiwgaGFsZiwgaGFsZiAtIDMwLCAwLCBNYXRoLlBJICogMik7XG4gIGN0eC5zdHJva2UoKTtcbiAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAvLyBDZW50ZXIgNS1wb2ludCBzdGFnZSBzdGFyIGVtYmxlbVxuICBjdHguYmVnaW5QYXRoKCk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgMTA7IGkrKykge1xuICAgIGNvbnN0IHIgPSBpICUgMiA9PT0gMCA/IDY0IDogMjg7XG4gICAgY29uc3QgYW5nbGUgPSAoaSAqIE1hdGguUEkpIC8gNSAtIE1hdGguUEkgKiAwLjU7XG4gICAgY29uc3QgeCA9IGhhbGYgKyBNYXRoLmNvcyhhbmdsZSkgKiByO1xuICAgIGNvbnN0IHkgPSBoYWxmICsgTWF0aC5zaW4oYW5nbGUpICogcjtcbiAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gIH1cbiAgY3R4LmNsb3NlUGF0aCgpO1xuICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyNTMsIDIyNCwgMC41NSknO1xuICBjdHguZmlsbCgpO1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjk1KSc7XG4gIGN0eC5saW5lV2lkdGggPSA0O1xuICBjdHguc3Ryb2tlKCk7XG5cbiAgY29uc3QgdGV4ID0gbmV3IFRIUkVFLkNhbnZhc1RleHR1cmUoY2FudmFzKTtcbiAgdGV4LmNvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgdGV4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgcmV0dXJuIHRleDtcbn1cblxuZnVuY3Rpb24gY3JlYXRlRW1wdHlQb29sKGNvdW50OiBudW1iZXIpOiBGaW5hbGVQYXJ0aWNsZVtdIHtcbiAgY29uc3QgcG9vbDogRmluYWxlUGFydGljbGVbXSA9IFtdO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICBwb29sLnB1c2goe1xuICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgIHB4OiAwLFxuICAgICAgcHk6IDAsXG4gICAgICBwejogMCxcbiAgICAgIHZ4OiAwLFxuICAgICAgdnk6IDAsXG4gICAgICB2ejogMCxcbiAgICAgIHJ4OiAwLFxuICAgICAgcnk6IDAsXG4gICAgICByejogMCxcbiAgICAgIHJ2eDogMCxcbiAgICAgIHJ2eTogMCxcbiAgICAgIHJ2ejogMCxcbiAgICAgIHNjYWxlWDogMSxcbiAgICAgIHNjYWxlWTogMSxcbiAgICAgIHNjYWxlWjogMSxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAxLFxuICAgICAgZ3Jhdml0eTogMyxcbiAgICAgIGRyYWc6IDAuOTgsXG4gICAgICBzd2F5QW1wOiAwLFxuICAgICAgc3dheUZyZXE6IDAsXG4gICAgICBwaGFzZTogMCxcbiAgICAgIHR3aW5rbGU6IGZhbHNlLFxuICAgIH0pO1xuICB9XG4gIHJldHVybiBwb29sO1xufVxuXG5leHBvcnQgY2xhc3MgU3VtbWl0RmluYWxlRWZmZWN0cyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBkdW1teSA9IG5ldyBUSFJFRS5PYmplY3QzRCgpO1xuXG4gIC8vIEluc3RhbmNlZCBwYXJ0aWNsZSBzeXN0ZW1zICg0IGRyYXcgY2FsbHMgdG90YWwgZm9yIDY4MCsgcGFydGljbGVzKVxuICBwcml2YXRlIGNvbmZldHRpTWVzaDogVEhSRUUuSW5zdGFuY2VkTWVzaDtcbiAgcHJpdmF0ZSBjb25mZXR0aVBvb2w6IEZpbmFsZVBhcnRpY2xlW107XG4gIHByaXZhdGUgc3Rhck1lc2g6IFRIUkVFLkluc3RhbmNlZE1lc2g7XG4gIHByaXZhdGUgc3RhclBvb2w6IEZpbmFsZVBhcnRpY2xlW107XG4gIHByaXZhdGUgc3BhcmtsZU1lc2g6IFRIUkVFLkluc3RhbmNlZE1lc2g7XG4gIHByaXZhdGUgc3BhcmtsZVBvb2w6IEZpbmFsZVBhcnRpY2xlW107XG4gIHByaXZhdGUgc3RyZWFtZXJNZXNoOiBUSFJFRS5JbnN0YW5jZWRNZXNoO1xuICBwcml2YXRlIHN0cmVhbWVyUG9vbDogRmluYWxlUGFydGljbGVbXTtcblxuICAvLyBTdGFnZSBnbG93ICYgc3dlZXBpbmcgc3BvdGxpZ2h0c1xuICBwcml2YXRlIHN0YWdlRmxvb3JNZXNoOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIHN0YWdlRmxvb3JNYXQ6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICBwcml2YXRlIHB1bHNlUmluZ3M6IFB1bHNlUmluZ1JpZ1tdID0gW107XG4gIHByaXZhdGUgc3BvdGxpZ2h0czogU3BvdGxpZ2h0UmlnW10gPSBbXTtcbiAgcHJpdmF0ZSBzdGFnZUxpZ2h0OiBUSFJFRS5Qb2ludExpZ2h0O1xuXG4gIC8vIFJ1bnRpbWUgc3RhdGVcbiAgcHJpdmF0ZSBhY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjZW50ZXJYID0gMDtcbiAgcHJpdmF0ZSBjZW50ZXJZOiBudW1iZXIgPSBDTElGRl9DT05TVEFOVFMuU1VNTUlUX0hFSUdIVCArIDAuNDI7XG4gIHByaXZhdGUgY2VudGVyWiA9IC0xLjM1O1xuICBwcml2YXRlIGZpbmFsZVRpbWUgPSAwO1xuICBwcml2YXRlIHZvbGxleVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBzaG93ZXJUaW1lciA9IDA7XG4gIHByaXZhdGUgcHVsc2VUaW1lciA9IDA7XG4gIHByaXZhdGUgdm9sbGV5U2lkZSA9IDE7XG5cbiAgY29uc3RydWN0b3Ioc2NlbmU6IFRIUkVFLlNjZW5lKSB7XG4gICAgdGhpcy5ncm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgc2NlbmUuYWRkKHRoaXMuZ3JvdXApO1xuXG4gICAgY29uc3QgdG1wQ29sID0gbmV3IFRIUkVFLkNvbG9yKCk7XG5cbiAgICAvLyAxLiBGbHV0dGVyaW5nIGZvaWwgY29uZmV0dGkgKEluc3RhbmNlZE1lc2gpXG4gICAgY29uc3QgY29uZmV0dGlHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgwLjI0LCAwLjE0KTtcbiAgICBjb25zdCBjb25mZXR0aU1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgIH0pO1xuICAgIHRoaXMuY29uZmV0dGlNZXNoID0gbmV3IFRIUkVFLkluc3RhbmNlZE1lc2goY29uZmV0dGlHZW8sIGNvbmZldHRpTWF0LCBNQVhfQ09ORkVUVEkpO1xuICAgIHRoaXMuY29uZmV0dGlNZXNoLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNvbmZldHRpTWVzaC5jb3VudCA9IDA7XG4gICAgdGhpcy5jb25mZXR0aU1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuY29uZmV0dGlQb29sID0gY3JlYXRlRW1wdHlQb29sKE1BWF9DT05GRVRUSSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNQVhfQ09ORkVUVEk7IGkrKykge1xuICAgICAgdG1wQ29sLnNldEhleChDT05DRVJUX1BBTEVUVEVbaSAlIENPTkNFUlRfUEFMRVRURS5sZW5ndGhdKTtcbiAgICAgIHRoaXMuY29uZmV0dGlNZXNoLnNldENvbG9yQXQoaSwgdG1wQ29sKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY29uZmV0dGlNZXNoLmluc3RhbmNlQ29sb3IpIHRoaXMuY29uZmV0dGlNZXNoLmluc3RhbmNlQ29sb3IubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuY29uZmV0dGlNZXNoKTtcblxuICAgIC8vIDIuIFNoaW1tZXJpbmcgNS1wb2ludCBzdGFycyAoSW5zdGFuY2VkTWVzaClcbiAgICBjb25zdCBzdGFyR2VvID0gY3JlYXRlU3RhclNoYXBlR2VvbWV0cnkoNSwgMC4yMiwgMC4wOTUpO1xuICAgIGNvbnN0IHN0YXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmZmZmZmLFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICB9KTtcbiAgICB0aGlzLnN0YXJNZXNoID0gbmV3IFRIUkVFLkluc3RhbmNlZE1lc2goc3Rhckdlbywgc3Rhck1hdCwgTUFYX1NUQVJTKTtcbiAgICB0aGlzLnN0YXJNZXNoLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0YXJNZXNoLmNvdW50ID0gMDtcbiAgICB0aGlzLnN0YXJNZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnN0YXJQb29sID0gY3JlYXRlRW1wdHlQb29sKE1BWF9TVEFSUyk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNQVhfU1RBUlM7IGkrKykge1xuICAgICAgdG1wQ29sLnNldEhleChTVEFSX1BBTEVUVEVbaSAlIFNUQVJfUEFMRVRURS5sZW5ndGhdKTtcbiAgICAgIHRoaXMuc3Rhck1lc2guc2V0Q29sb3JBdChpLCB0bXBDb2wpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGFyTWVzaC5pbnN0YW5jZUNvbG9yKSB0aGlzLnN0YXJNZXNoLmluc3RhbmNlQ29sb3IubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuc3Rhck1lc2gpO1xuXG4gICAgLy8gMy4gQWRkaXRpdmUgNC1wb2ludCBzdGFnZSBzcGFya2xlIG1vdGVzIChJbnN0YW5jZWRNZXNoKVxuICAgIGNvbnN0IHNwYXJrbGVHZW8gPSBjcmVhdGVTdGFyU2hhcGVHZW9tZXRyeSg0LCAwLjE2LCAwLjAzNik7XG4gICAgY29uc3Qgc3BhcmtsZU1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuOTIsXG4gICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICB9KTtcbiAgICB0aGlzLnNwYXJrbGVNZXNoID0gbmV3IFRIUkVFLkluc3RhbmNlZE1lc2goc3BhcmtsZUdlbywgc3BhcmtsZU1hdCwgTUFYX1NQQVJLTEVTKTtcbiAgICB0aGlzLnNwYXJrbGVNZXNoLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNwYXJrbGVNZXNoLmNvdW50ID0gMDtcbiAgICB0aGlzLnNwYXJrbGVNZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnNwYXJrbGVQb29sID0gY3JlYXRlRW1wdHlQb29sKE1BWF9TUEFSS0xFUyk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNQVhfU1BBUktMRVM7IGkrKykge1xuICAgICAgdG1wQ29sLnNldEhleChTVEFSX1BBTEVUVEVbaSAlIFNUQVJfUEFMRVRURS5sZW5ndGhdKTtcbiAgICAgIHRoaXMuc3BhcmtsZU1lc2guc2V0Q29sb3JBdChpLCB0bXBDb2wpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zcGFya2xlTWVzaC5pbnN0YW5jZUNvbG9yKSB0aGlzLnNwYXJrbGVNZXNoLmluc3RhbmNlQ29sb3IubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuc3BhcmtsZU1lc2gpO1xuXG4gICAgLy8gNC4gQ29sb3JmdWwgd2F2eSBjb25jZXJ0IHN0cmVhbWVycyAvIHJpYmJvbnMgKEluc3RhbmNlZE1lc2gpXG4gICAgY29uc3Qgc3RyZWFtZXJHZW8gPSBjcmVhdGVXYXZ5U3RyZWFtZXJHZW9tZXRyeSgpO1xuICAgIGNvbnN0IHN0cmVhbWVyTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmZmZmZixcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgfSk7XG4gICAgdGhpcy5zdHJlYW1lck1lc2ggPSBuZXcgVEhSRUUuSW5zdGFuY2VkTWVzaChzdHJlYW1lckdlbywgc3RyZWFtZXJNYXQsIE1BWF9TVFJFQU1FUlMpO1xuICAgIHRoaXMuc3RyZWFtZXJNZXNoLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0cmVhbWVyTWVzaC5jb3VudCA9IDA7XG4gICAgdGhpcy5zdHJlYW1lck1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc3RyZWFtZXJQb29sID0gY3JlYXRlRW1wdHlQb29sKE1BWF9TVFJFQU1FUlMpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgTUFYX1NUUkVBTUVSUzsgaSsrKSB7XG4gICAgICB0bXBDb2wuc2V0SGV4KENPTkNFUlRfUEFMRVRURVtpICUgQ09OQ0VSVF9QQUxFVFRFLmxlbmd0aF0pO1xuICAgICAgdGhpcy5zdHJlYW1lck1lc2guc2V0Q29sb3JBdChpLCB0bXBDb2wpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdHJlYW1lck1lc2guaW5zdGFuY2VDb2xvcikgdGhpcy5zdHJlYW1lck1lc2guaW5zdGFuY2VDb2xvci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5zdHJlYW1lck1lc2gpO1xuXG4gICAgLy8gNS4gR2xvd2luZyBTdGFyIFN0YWdlIEZsb29yIEVtYmxlbVxuICAgIGNvbnN0IHN0YWdlVGV4ID0gY3JlYXRlU3RhZ2VGbG9vclRleHR1cmUoKTtcbiAgICB0aGlzLnN0YWdlRmxvb3JNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgbWFwOiBzdGFnZVRleCxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC45MixcbiAgICAgIGJsZW5kaW5nOiBUSFJFRS5BZGRpdGl2ZUJsZW5kaW5nLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG4gICAgdGhpcy5zdGFnZUZsb29yTWVzaCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDUuMiwgNS4yKSwgdGhpcy5zdGFnZUZsb29yTWF0KTtcbiAgICB0aGlzLnN0YWdlRmxvb3JNZXNoLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAqIDAuNTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLnN0YWdlRmxvb3JNZXNoKTtcblxuICAgIC8vIDYuIEV4cGFuZGluZyBTdGFnZSBCZWF0IFB1bHNlIFJpbmdzXG4gICAgY29uc3QgcmluZ0dlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMC44OCwgMS4wLCAzMik7XG4gICAgY29uc3QgcmluZ0NvbG9ycyA9IFsweGZmZDQyNiwgMHhmZjJhODVdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogcmluZ0NvbG9yc1tpXSxcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDAsXG4gICAgICAgIGJsZW5kaW5nOiBUSFJFRS5BZGRpdGl2ZUJsZW5kaW5nLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKHJpbmdHZW8sIG1hdCk7XG4gICAgICBtZXNoLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAqIDAuNTtcbiAgICAgIG1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgdGhpcy5ncm91cC5hZGQobWVzaCk7XG4gICAgICB0aGlzLnB1bHNlUmluZ3MucHVzaCh7XG4gICAgICAgIG1lc2gsXG4gICAgICAgIG1hdCxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBkdXJhdGlvbjogMS4zNSxcbiAgICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIDcuIFN3ZWVwaW5nIENvbmNlcnQgU3BvdGxpZ2h0IENvbmVzICg0IGFkZGl0aXZlIHZvbHVtZXRyaWMgYmVhbXMpXG4gICAgY29uc3QgYmVhbVRleCA9IGNyZWF0ZVNwb3RsaWdodEJlYW1UZXh0dXJlKCk7XG4gICAgY29uc3QgYmVhbUhlaWdodCA9IDEzLjU7XG4gICAgY29uc3QgYmVhbUdlbyA9IG5ldyBUSFJFRS5Db25lR2VvbWV0cnkoMS43NSwgYmVhbUhlaWdodCwgMTYsIDEsIHRydWUpO1xuICAgIC8vIFNoaWZ0IGdlb21ldHJ5IHNvIG9yaWdpbiBpcyBhdCB0aGUgbmFycm93IGVtaXR0ZXIgYXBleCAoeSA9IDApIGFuZCBjb25lIGV4dGVuZHMgdXB3YXJkIGFsb25nICtZXG4gICAgYmVhbUdlby50cmFuc2xhdGUoMCwgLWJlYW1IZWlnaHQgKiAwLjUsIDApO1xuICAgIGJlYW1HZW8ucm90YXRlWChNYXRoLlBJKTtcblxuICAgIGNvbnN0IGJlYW1EZWZzID0gW1xuICAgICAgeyBveDogLTQuMiwgb3o6IDAuNiwgY29sb3I6IDB4ZmYyYTg1LCB5YXc6IDAuMjUsIHBpdGNoOiAwLjM0LCBhbXA6IDAuMjYsIGZyZXE6IDEuNDUsIHBoYXNlOiAwLjAgfSxcbiAgICAgIHsgb3g6IDQuMiwgb3o6IDAuNiwgY29sb3I6IDB4MDBkNGZmLCB5YXc6IC0wLjI1LCBwaXRjaDogLTAuMzQsIGFtcDogMC4yNiwgZnJlcTogMS41NSwgcGhhc2U6IDEuNiB9LFxuICAgICAgeyBveDogLTMuMiwgb3o6IC0yLjgsIGNvbG9yOiAweGZmZDQyNiwgeWF3OiAwLjE1LCBwaXRjaDogMC4yNCwgYW1wOiAwLjIyLCBmcmVxOiAxLjI1LCBwaGFzZTogMy4xIH0sXG4gICAgICB7IG94OiAzLjIsIG96OiAtMi44LCBjb2xvcjogMHhjMDg0ZmMsIHlhdzogLTAuMTUsIHBpdGNoOiAtMC4yNCwgYW1wOiAwLjIyLCBmcmVxOiAxLjM1LCBwaGFzZTogNC41IH0sXG4gICAgXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYmVhbURlZnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGQgPSBiZWFtRGVmc1tpXTtcbiAgICAgIGNvbnN0IHBpdm90ID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgICBwaXZvdC51c2VyRGF0YS5veCA9IGQub3g7XG4gICAgICBwaXZvdC51c2VyRGF0YS5veiA9IGQub3o7XG4gICAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBtYXA6IGJlYW1UZXgsXG4gICAgICAgIGNvbG9yOiBkLmNvbG9yLFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC4zMixcbiAgICAgICAgYmxlbmRpbmc6IFRIUkVFLkFkZGl0aXZlQmxlbmRpbmcsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBjb25lID0gbmV3IFRIUkVFLk1lc2goYmVhbUdlbywgbWF0KTtcbiAgICAgIHBpdm90LmFkZChjb25lKTtcbiAgICAgIHRoaXMuZ3JvdXAuYWRkKHBpdm90KTtcbiAgICAgIHRoaXMuc3BvdGxpZ2h0cy5wdXNoKHtcbiAgICAgICAgcGl2b3QsXG4gICAgICAgIG1hdCxcbiAgICAgICAgYmFzZVlhdzogZC55YXcsXG4gICAgICAgIGJhc2VQaXRjaDogZC5waXRjaCxcbiAgICAgICAgc3dlZXBBbXA6IGQuYW1wLFxuICAgICAgICBzd2VlcEZyZXE6IGQuZnJlcSxcbiAgICAgICAgcGhhc2U6IGQucGhhc2UsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyA4LiBEeW5hbWljIFN0YWdlIEFjY2VudCBQb2ludExpZ2h0IChhY3RpdmUgb25seSBkdXJpbmcgc3VtbWl0IGZpbmFsZSlcbiAgICB0aGlzLnN0YWdlTGlnaHQgPSBuZXcgVEhSRUUuUG9pbnRMaWdodCgweGZmZTA4MiwgMCwgMTQsIDIpO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuc3RhZ2VMaWdodCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnQoeDogbnVtYmVyLCB5OiBudW1iZXIsIHo6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLmNlbnRlclggPSB4O1xuICAgIHRoaXMuY2VudGVyWSA9IHk7XG4gICAgdGhpcy5jZW50ZXJaID0gejtcbiAgICB0aGlzLmZpbmFsZVRpbWUgPSAwO1xuICAgIHRoaXMudm9sbGV5VGltZXIgPSAxLjQ1O1xuICAgIHRoaXMuc2hvd2VyVGltZXIgPSAwLjA4O1xuICAgIHRoaXMucHVsc2VUaW1lciA9IDEuMTtcbiAgICB0aGlzLnZvbGxleVNpZGUgPSAxO1xuXG4gICAgdGhpcy5jbGVhclBvb2xzKCk7XG4gICAgdGhpcy5ncm91cC52aXNpYmxlID0gdHJ1ZTtcblxuICAgIC8vIEFuY2hvciBzdGFnZSBmbG9vciBlbWJsZW0gJiBzcG90bGlnaHRzIGFyb3VuZCB0aGUgcGVyZm9ybWVyXG4gICAgY29uc3QgZmxvb3JZID0gQ0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFQgKyAwLjQ0NTtcbiAgICB0aGlzLnN0YWdlRmxvb3JNZXNoLnBvc2l0aW9uLnNldCh4LCBmbG9vclksIHopO1xuICAgIHRoaXMuc3RhZ2VGbG9vck1lc2guc2NhbGUuc2V0U2NhbGFyKDAuMTUpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNwb3RsaWdodHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwb3RsaWdodHNbaV07XG4gICAgICBjb25zdCBveCA9IHMucGl2b3QudXNlckRhdGEub3ggYXMgbnVtYmVyO1xuICAgICAgY29uc3Qgb3ogPSBzLnBpdm90LnVzZXJEYXRhLm96IGFzIG51bWJlcjtcbiAgICAgIHMucGl2b3QucG9zaXRpb24uc2V0KHggKyBveCwgZmxvb3JZIC0gMC4wNSwgeiArIG96KTtcbiAgICB9XG5cbiAgICB0aGlzLnN0YWdlTGlnaHQucG9zaXRpb24uc2V0KHgsIHkgKyAyLjM1LCB6ICsgMi40KTtcbiAgICB0aGlzLnN0YWdlTGlnaHQuaW50ZW5zaXR5ID0gNC4yO1xuXG4gICAgLy8gVHJpZ2dlciBpbW1lZGlhdGUgZXhwYW5kaW5nIHN0YWdlIHB1bHNlIHJpbmdcbiAgICB0aGlzLnRyaWdnZXJQdWxzZVJpbmcoMCk7XG5cbiAgICAvLyBHcmFuZCBPcGVuaW5nIENvbmNlcnQgU2Fsdm86IHR3aW4gbGVmdC9yaWdodCBzdGFnZSBjYW5ub25zICsgc3RhciBoYWxvICsgc3BhcmtsZSBmb3VudGFpbiFcbiAgICB0aGlzLnNwYXduQ2Fubm9uQnVyc3QoLTEsIDg4LCAyMCk7XG4gICAgdGhpcy5zcGF3bkNhbm5vbkJ1cnN0KDEsIDg4LCAyMCk7XG4gICAgdGhpcy5zcGF3blN0YXJIYWxvKDU2KTtcbiAgICB0aGlzLnNwYXduU3BhcmtsZUZvdW50YWluKDcyKTtcbiAgICB0aGlzLnNwYXduT3ZlcmhlYWRTaG93ZXIoMjQpO1xuICB9XG5cbiAgcHVibGljIHN0b3AoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnN0YWdlTGlnaHQuaW50ZW5zaXR5ID0gMDtcbiAgICB0aGlzLmNsZWFyUG9vbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJQb29scygpOiB2b2lkIHtcbiAgICBjb25zdCBwb29scyA9IFt0aGlzLmNvbmZldHRpUG9vbCwgdGhpcy5zdGFyUG9vbCwgdGhpcy5zcGFya2xlUG9vbCwgdGhpcy5zdHJlYW1lclBvb2xdO1xuICAgIGZvciAobGV0IHAgPSAwOyBwIDwgcG9vbHMubGVuZ3RoOyBwKyspIHtcbiAgICAgIGNvbnN0IHBvb2wgPSBwb29sc1twXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9vbC5sZW5ndGg7IGkrKykge1xuICAgICAgICBwb29sW2ldLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmNvbmZldHRpTWVzaC5jb3VudCA9IDA7XG4gICAgdGhpcy5jb25mZXR0aU1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc3Rhck1lc2guY291bnQgPSAwO1xuICAgIHRoaXMuc3Rhck1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc3BhcmtsZU1lc2guY291bnQgPSAwO1xuICAgIHRoaXMuc3BhcmtsZU1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc3RyZWFtZXJNZXNoLmNvdW50ID0gMDtcbiAgICB0aGlzLnN0cmVhbWVyTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnB1bHNlUmluZ3MubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRoaXMucHVsc2VSaW5nc1tpXS5hY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMucHVsc2VSaW5nc1tpXS5tZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJQdWxzZVJpbmcoc2xvdEluZGV4PzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmluZyA9XG4gICAgICBzbG90SW5kZXggIT09IHVuZGVmaW5lZFxuICAgICAgICA/IHRoaXMucHVsc2VSaW5nc1tzbG90SW5kZXggJSB0aGlzLnB1bHNlUmluZ3MubGVuZ3RoXVxuICAgICAgICA6IHRoaXMucHVsc2VSaW5ncy5maW5kKChyKSA9PiAhci5hY3RpdmUpID8/IHRoaXMucHVsc2VSaW5nc1swXTtcbiAgICByaW5nLmFjdGl2ZSA9IHRydWU7XG4gICAgcmluZy5hZ2UgPSAwO1xuICAgIHJpbmcubWVzaC5wb3NpdGlvbi5zZXQodGhpcy5jZW50ZXJYLCBDTElGRl9DT05TVEFOVFMuU1VNTUlUX0hFSUdIVCArIDAuNDU1LCB0aGlzLmNlbnRlclopO1xuICAgIHJpbmcubWVzaC5zY2FsZS5zZXRTY2FsYXIoMC41KTtcbiAgICByaW5nLm1hdC5vcGFjaXR5ID0gMC44NTtcbiAgICByaW5nLm1lc2gudmlzaWJsZSA9IHRydWU7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ2Fubm9uQnVyc3Qoc2lkZTogLTEgfCAxLCBjb25mZXR0aUNvdW50OiBudW1iZXIsIHN0cmVhbWVyQ291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG9yaWdpblggPSB0aGlzLmNlbnRlclggKyBzaWRlICogMy42O1xuICAgIGNvbnN0IG9yaWdpblkgPSB0aGlzLmNlbnRlclkgKyAwLjQ1O1xuICAgIGNvbnN0IG9yaWdpblogPSB0aGlzLmNlbnRlclogKyAwLjM1O1xuXG4gICAgLy8gQ29uZmV0dGkgY2Fubm9uIGJsYXN0IGFyY2luZyBpbndhcmQgJiBmcmFtaW5nIHRoZSBwZXJmb3JtZXIgKyBzdW1taXQgYXJjaFxuICAgIGxldCBzcGF3bmVkID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuY29uZmV0dGlQb29sLmxlbmd0aCAmJiBzcGF3bmVkIDwgY29uZmV0dGlDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5jb25mZXR0aVBvb2xbaV07XG4gICAgICBpZiAocC5hY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgcC5hY3RpdmUgPSB0cnVlO1xuICAgICAgcC5weCA9IG9yaWdpblggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjg7XG4gICAgICBwLnB5ID0gb3JpZ2luWSArIE1hdGgucmFuZG9tKCkgKiAwLjY7XG4gICAgICBwLnB6ID0gb3JpZ2luWiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEuMTtcbiAgICAgIHAudnggPSAtc2lkZSAqICgyLjIgKyBNYXRoLnJhbmRvbSgpICogNC4yKSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEuODtcbiAgICAgIHAudnkgPSAzLjIgKyBNYXRoLnJhbmRvbSgpICogMy44O1xuICAgICAgcC52eiA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMuODtcbiAgICAgIHAucnggPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBwLnJ5ID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgcC5yeiA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIHAucnZ4ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQ7XG4gICAgICBwLnJ2eSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0O1xuICAgICAgcC5ydnogPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMjtcbiAgICAgIGNvbnN0IHMgPSAwLjggKyBNYXRoLnJhbmRvbSgpICogMC44NTtcbiAgICAgIHAuc2NhbGVYID0gcztcbiAgICAgIHAuc2NhbGVZID0gcyAqICgwLjcgKyBNYXRoLnJhbmRvbSgpICogMC41KTtcbiAgICAgIHAuc2NhbGVaID0gMTtcbiAgICAgIHAubGlmZSA9IDA7XG4gICAgICBwLm1heExpZmUgPSAzLjQgKyBNYXRoLnJhbmRvbSgpICogMi4wO1xuICAgICAgcC5ncmF2aXR5ID0gMi4wNTtcbiAgICAgIHAuZHJhZyA9IDAuOTYyO1xuICAgICAgcC5zd2F5QW1wID0gMC45NSArIE1hdGgucmFuZG9tKCkgKiAxLjM1O1xuICAgICAgcC5zd2F5RnJlcSA9IDMuMiArIE1hdGgucmFuZG9tKCkgKiAyLjg7XG4gICAgICBwLnBoYXNlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgcC50d2lua2xlID0gZmFsc2U7XG4gICAgICBzcGF3bmVkKys7XG4gICAgfVxuXG4gICAgLy8gTG9uZyBjb2xvcmZ1bCBjb25jZXJ0IHN0cmVhbWVycyBzaG9vdGluZyBhY3Jvc3MgdGhlIHNreVxuICAgIGxldCBzU3Bhd25lZCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnN0cmVhbWVyUG9vbC5sZW5ndGggJiYgc1NwYXduZWQgPCBzdHJlYW1lckNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnN0cmVhbWVyUG9vbFtpXTtcbiAgICAgIGlmIChwLmFjdGl2ZSkgY29udGludWU7XG4gICAgICBwLmFjdGl2ZSA9IHRydWU7XG4gICAgICBwLnB4ID0gb3JpZ2luWCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNTtcbiAgICAgIHAucHkgPSBvcmlnaW5ZICsgMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjQ7XG4gICAgICBwLnB6ID0gb3JpZ2luWiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuODtcbiAgICAgIHAudnggPSAtc2lkZSAqICgyLjQgKyBNYXRoLnJhbmRvbSgpICogMy41KSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEuMztcbiAgICAgIHAudnkgPSAzLjYgKyBNYXRoLnJhbmRvbSgpICogMy40O1xuICAgICAgcC52eiA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMuMjtcbiAgICAgIHAucnggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxLjY7XG4gICAgICBwLnJ5ID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgcC5yeiA9IC1zaWRlICogKDAuNCArIE1hdGgucmFuZG9tKCkgKiAwLjcpO1xuICAgICAgcC5ydnggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAzLjg7XG4gICAgICBwLnJ2eSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDYuNTtcbiAgICAgIHAucnZ6ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMy4yO1xuICAgICAgcC5zY2FsZVggPSAwLjg1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDU7XG4gICAgICBwLnNjYWxlWSA9IDAuOCArIE1hdGgucmFuZG9tKCkgKiAwLjY1O1xuICAgICAgcC5zY2FsZVogPSAxO1xuICAgICAgcC5saWZlID0gMDtcbiAgICAgIHAubWF4TGlmZSA9IDIuOCArIE1hdGgucmFuZG9tKCkgKiAxLjY7XG4gICAgICBwLmdyYXZpdHkgPSAyLjY1O1xuICAgICAgcC5kcmFnID0gMC45NzI7XG4gICAgICBwLnN3YXlBbXAgPSAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuODtcbiAgICAgIHAuc3dheUZyZXEgPSAyLjYgKyBNYXRoLnJhbmRvbSgpICogMi4wO1xuICAgICAgcC5waGFzZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIHAudHdpbmtsZSA9IGZhbHNlO1xuICAgICAgc1NwYXduZWQrKztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3RhckhhbG8oY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGxldCBzcGF3bmVkID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc3RhclBvb2wubGVuZ3RoICYmIHNwYXduZWQgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5zdGFyUG9vbFtpXTtcbiAgICAgIGlmIChwLmFjdGl2ZSkgY29udGludWU7XG4gICAgICBwLmFjdGl2ZSA9IHRydWU7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHJhZGl1cyA9IDAuNzUgKyBNYXRoLnJhbmRvbSgpICogMi44O1xuICAgICAgcC5weCA9IHRoaXMuY2VudGVyWCArIE1hdGguY29zKGFuZ2xlKSAqIHJhZGl1cztcbiAgICAgIHAucHkgPSB0aGlzLmNlbnRlclkgKyAwLjUgKyBNYXRoLnJhbmRvbSgpICogMi42O1xuICAgICAgcC5weiA9IHRoaXMuY2VudGVyWiArIE1hdGguc2luKGFuZ2xlKSAqIHJhZGl1cztcbiAgICAgIGNvbnN0IG91dFNwZWVkID0gMS4wICsgTWF0aC5yYW5kb20oKSAqIDIuMTtcbiAgICAgIHAudnggPSBNYXRoLmNvcyhhbmdsZSkgKiBvdXRTcGVlZDtcbiAgICAgIHAudnkgPSAxLjMgKyBNYXRoLnJhbmRvbSgpICogMi40O1xuICAgICAgcC52eiA9IE1hdGguc2luKGFuZ2xlKSAqIG91dFNwZWVkO1xuICAgICAgcC5yeCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNjtcbiAgICAgIHAucnkgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBwLnJ6ID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgcC5ydnggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyLjU7XG4gICAgICBwLnJ2eSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDUuMDtcbiAgICAgIHAucnZ6ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNS41O1xuICAgICAgY29uc3QgcyA9IDAuNTggKyBNYXRoLnJhbmRvbSgpICogMC44NTtcbiAgICAgIHAuc2NhbGVYID0gcztcbiAgICAgIHAuc2NhbGVZID0gcztcbiAgICAgIHAuc2NhbGVaID0gcztcbiAgICAgIHAubGlmZSA9IDA7XG4gICAgICBwLm1heExpZmUgPSAyLjAgKyBNYXRoLnJhbmRvbSgpICogMS40O1xuICAgICAgcC5ncmF2aXR5ID0gMC45NTtcbiAgICAgIHAuZHJhZyA9IDAuOTc7XG4gICAgICBwLnN3YXlBbXAgPSAwLjQ1O1xuICAgICAgcC5zd2F5RnJlcSA9IDMuNTtcbiAgICAgIHAucGhhc2UgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBwLnR3aW5rbGUgPSB0cnVlO1xuICAgICAgc3Bhd25lZCsrO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya2xlRm91bnRhaW4oY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGxldCBzcGF3bmVkID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc3BhcmtsZVBvb2wubGVuZ3RoICYmIHNwYXduZWQgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5zcGFya2xlUG9vbFtpXTtcbiAgICAgIGlmIChwLmFjdGl2ZSkgY29udGludWU7XG4gICAgICBwLmFjdGl2ZSA9IHRydWU7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHIgPSAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDMuNDtcbiAgICAgIHAucHggPSB0aGlzLmNlbnRlclggKyBNYXRoLmNvcyhhbmdsZSkgKiByO1xuICAgICAgcC5weSA9IHRoaXMuY2VudGVyWSArIE1hdGgucmFuZG9tKCkgKiAxLjY7XG4gICAgICBwLnB6ID0gdGhpcy5jZW50ZXJaICsgTWF0aC5zaW4oYW5nbGUpICogcjtcbiAgICAgIHAudnggPSBNYXRoLmNvcyhhbmdsZSkgKiAoMC4zNSArIE1hdGgucmFuZG9tKCkgKiAxLjEpO1xuICAgICAgcC52eSA9IDEuNCArIE1hdGgucmFuZG9tKCkgKiAyLjQ7XG4gICAgICBwLnZ6ID0gTWF0aC5zaW4oYW5nbGUpICogKDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMS4xKTtcbiAgICAgIHAucnggPSAwO1xuICAgICAgcC5yeSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJO1xuICAgICAgcC5yeiA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJO1xuICAgICAgcC5ydnggPSAwO1xuICAgICAgcC5ydnkgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0LjA7XG4gICAgICBwLnJ2eiA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQuMDtcbiAgICAgIGNvbnN0IHMgPSAwLjYgKyBNYXRoLnJhbmRvbSgpICogMC45NTtcbiAgICAgIHAuc2NhbGVYID0gcztcbiAgICAgIHAuc2NhbGVZID0gcztcbiAgICAgIHAuc2NhbGVaID0gcztcbiAgICAgIHAubGlmZSA9IDA7XG4gICAgICBwLm1heExpZmUgPSAxLjMgKyBNYXRoLnJhbmRvbSgpICogMS4yO1xuICAgICAgcC5ncmF2aXR5ID0gLTAuMzI7IC8vIEdlbnRseSBmbG9hdHMgdXB3YXJkIGxpa2Ugc3RhZ2UgZmFpcnkgZ2xpdHRlciFcbiAgICAgIHAuZHJhZyA9IDAuOTc7XG4gICAgICBwLnN3YXlBbXAgPSAwLjU7XG4gICAgICBwLnN3YXlGcmVxID0gNC4yO1xuICAgICAgcC5waGFzZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIHAudHdpbmtsZSA9IHRydWU7XG4gICAgICBzcGF3bmVkKys7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bk92ZXJoZWFkU2hvd2VyKGNvbmZldHRpQ291bnQgPSAxMik6IHZvaWQge1xuICAgIC8vIEx1c2ggY29udGludW91cyBzbm93ZmFsbCBvZiBjb25mZXR0aSwgc3RhcnMgJiByaXNpbmcgc3RhZ2Ugc3BhcmtsZXNcbiAgICBsZXQgc3Bhd25lZCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmNvbmZldHRpUG9vbC5sZW5ndGggJiYgc3Bhd25lZCA8IGNvbmZldHRpQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuY29uZmV0dGlQb29sW2ldO1xuICAgICAgaWYgKHAuYWN0aXZlKSBjb250aW51ZTtcbiAgICAgIHAuYWN0aXZlID0gdHJ1ZTtcbiAgICAgIHAucHggPSB0aGlzLmNlbnRlclggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA4LjQ7XG4gICAgICBwLnB5ID0gdGhpcy5jZW50ZXJZICsgMy40ICsgTWF0aC5yYW5kb20oKSAqIDIuNDtcbiAgICAgIHAucHogPSB0aGlzLmNlbnRlclogKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0Ljg7XG4gICAgICBwLnZ4ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMS4xO1xuICAgICAgcC52eSA9IC0wLjU1IC0gTWF0aC5yYW5kb20oKSAqIDAuOTtcbiAgICAgIHAudnogPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxLjE7XG4gICAgICBwLnJ4ID0gTWF0aC5yYW5kb20oKSAqIDY7XG4gICAgICBwLnJ5ID0gTWF0aC5yYW5kb20oKSAqIDY7XG4gICAgICBwLnJ6ID0gTWF0aC5yYW5kb20oKSAqIDY7XG4gICAgICBwLnJ2eCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEwO1xuICAgICAgcC5ydnkgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMDtcbiAgICAgIHAucnZ6ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTA7XG4gICAgICBjb25zdCBzID0gMC44ICsgTWF0aC5yYW5kb20oKSAqIDAuODtcbiAgICAgIHAuc2NhbGVYID0gcztcbiAgICAgIHAuc2NhbGVZID0gcyAqIDAuNzg7XG4gICAgICBwLnNjYWxlWiA9IDE7XG4gICAgICBwLmxpZmUgPSAwO1xuICAgICAgcC5tYXhMaWZlID0gMy4yICsgTWF0aC5yYW5kb20oKSAqIDEuNjtcbiAgICAgIHAuZ3Jhdml0eSA9IDEuMTU7XG4gICAgICBwLmRyYWcgPSAwLjk4NTtcbiAgICAgIHAuc3dheUFtcCA9IDEuMSArIE1hdGgucmFuZG9tKCkgKiAxLjE7XG4gICAgICBwLnN3YXlGcmVxID0gMi44ICsgTWF0aC5yYW5kb20oKSAqIDIuMjtcbiAgICAgIHAucGhhc2UgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBwLnR3aW5rbGUgPSBmYWxzZTtcbiAgICAgIHNwYXduZWQrKztcbiAgICB9XG5cbiAgICB0aGlzLnNwYXduU3RhckhhbG8oMik7XG4gICAgdGhpcy5zcGF3blNwYXJrbGVGb3VudGFpbig1KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUG9vbChcbiAgICBwb29sOiBGaW5hbGVQYXJ0aWNsZVtdLFxuICAgIG1lc2g6IFRIUkVFLkluc3RhbmNlZE1lc2gsXG4gICAgZHQ6IG51bWJlcixcbiAgICBlbGFwc2VkOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGxldCBhY3RpdmVDb3VudCA9IDA7XG4gICAgY29uc3QgZHJhZ1BvdyA9IGR0ICogNjA7XG4gICAgY29uc3QgZmxvb3JMaW1pdCA9IENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUICsgMC40NTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9vbC5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHBvb2xbaV07XG4gICAgICBpZiAoIXAuYWN0aXZlKSBjb250aW51ZTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBkID0gTWF0aC5wb3cocC5kcmFnLCBkcmFnUG93KTtcbiAgICAgIHAudnggKj0gZDtcbiAgICAgIHAudnogKj0gZDtcbiAgICAgIHAudnkgPSBNYXRoLm1heCgtMi40LCBwLnZ5IC0gcC5ncmF2aXR5ICogZHQpO1xuXG4gICAgICBjb25zdCBzd2F5ID0gcC5zd2F5QW1wID4gMCA/IE1hdGguc2luKHAubGlmZSAqIHAuc3dheUZyZXEgKyBwLnBoYXNlKSAqIHAuc3dheUFtcCA6IDA7XG4gICAgICBwLnB4ICs9IChwLnZ4ICsgc3dheSkgKiBkdDtcbiAgICAgIHAucHkgKz0gcC52eSAqIGR0O1xuICAgICAgcC5weiArPSAocC52eiArIHN3YXkgKiAwLjQ1KSAqIGR0O1xuXG4gICAgICBpZiAocC5weSA8IGZsb29yTGltaXQgJiYgcC52eSA8IDApIHtcbiAgICAgICAgcC5weSA9IGZsb29yTGltaXQ7XG4gICAgICAgIHAudnkgPSAwO1xuICAgICAgICBwLnZ4ICo9IDAuODU7XG4gICAgICAgIHAudnogKj0gMC44NTtcbiAgICAgICAgcC5ydnggKj0gMC44O1xuICAgICAgICBwLnJ2eSAqPSAwLjg7XG4gICAgICAgIHAucnZ6ICo9IDAuODtcbiAgICAgIH1cblxuICAgICAgcC5yeCArPSBwLnJ2eCAqIGR0O1xuICAgICAgcC5yeSArPSBwLnJ2eSAqIGR0O1xuICAgICAgcC5yeiArPSBwLnJ2eiAqIGR0O1xuXG4gICAgICBjb25zdCB0ID0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgY29uc3QgZmFkZUluID0gTWF0aC5taW4oMSwgcC5saWZlIC8gMC4xMik7XG4gICAgICBjb25zdCBmYWRlT3V0ID0gdCA+IDAuNzIgPyBNYXRoLm1heCgwLjAxLCAoMSAtIHQpIC8gMC4yOCkgOiAxO1xuICAgICAgbGV0IGVudiA9IGZhZGVJbiAqIGZhZGVPdXQ7XG4gICAgICBpZiAocC50d2lua2xlKSB7XG4gICAgICAgIGVudiAqPSAwLjU4ICsgMC40MiAqIE1hdGguc2luKGVsYXBzZWQgKiAxNC4wICsgcC5waGFzZSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZHVtbXkucG9zaXRpb24uc2V0KHAucHgsIHAucHksIHAucHopO1xuICAgICAgdGhpcy5kdW1teS5yb3RhdGlvbi5zZXQocC5yeCwgcC5yeSwgcC5yeik7XG4gICAgICB0aGlzLmR1bW15LnNjYWxlLnNldChcbiAgICAgICAgTWF0aC5tYXgoMC4wMDUsIHAuc2NhbGVYICogZW52KSxcbiAgICAgICAgTWF0aC5tYXgoMC4wMDUsIHAuc2NhbGVZICogZW52KSxcbiAgICAgICAgTWF0aC5tYXgoMC4wMDUsIHAuc2NhbGVaICogZW52KSxcbiAgICAgICk7XG4gICAgICB0aGlzLmR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgICAgbWVzaC5zZXRNYXRyaXhBdChhY3RpdmVDb3VudCsrLCB0aGlzLmR1bW15Lm1hdHJpeCk7XG4gICAgfVxuXG4gICAgbWVzaC5jb3VudCA9IGFjdGl2ZUNvdW50O1xuICAgIG1lc2gudmlzaWJsZSA9IGFjdGl2ZUNvdW50ID4gMDtcbiAgICBpZiAoYWN0aXZlQ291bnQgPiAwKSB7XG4gICAgICBtZXNoLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogQWR2YW5jZXMgdGhlIGZpbmFsZSBlZmZlY3RzLiBSZXR1cm5zIHRydWUgb24gZnJhbWVzIHdoZXJlIGEgcGVyaW9kaWMgc3RhZ2UgY2Fubm9uIHZvbGxleSBmaXJlc1xuICAgKiBzbyB0aGUgY2FsbGVyIGNhbiBwbGF5IGEgc3luY2hyb25pemVkIGNvbmZldHRpIHBvcCBTRlguXG4gICAqL1xuICBwdWJsaWMgdXBkYXRlKGR0OiBudW1iZXIsIGVsYXBzZWQ6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5hY3RpdmUpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmZpbmFsZVRpbWUgKz0gZHQ7XG4gICAgbGV0IGNhbm5vbkZpcmVkID0gZmFsc2U7XG5cbiAgICAvLyBQZXJpb2RpYyBzdGFnZSBjYW5ub24gdm9sbGV5cyArIHN0YXIgaGFsb1xuICAgIHRoaXMudm9sbGV5VGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMudm9sbGV5VGltZXIgPD0gMCkge1xuICAgICAgdGhpcy52b2xsZXlUaW1lciA9IDEuNTU7XG4gICAgICBjb25zdCBzaWRlID0gdGhpcy52b2xsZXlTaWRlIGFzIC0xIHwgMTtcbiAgICAgIHRoaXMudm9sbGV5U2lkZSA9IC10aGlzLnZvbGxleVNpZGU7XG4gICAgICB0aGlzLnNwYXduQ2Fubm9uQnVyc3Qoc2lkZSwgNjgsIDE2KTtcbiAgICAgIHRoaXMuc3Bhd25TdGFySGFsbygyNik7XG4gICAgICB0aGlzLnNwYXduU3BhcmtsZUZvdW50YWluKDI4KTtcbiAgICAgIGNhbm5vbkZpcmVkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICAvLyBDb250aW51b3VzIHNoaW1tZXJpbmcgb3ZlcmhlYWQgY29uZmV0dGkgJiByaXNpbmcgZ2xpdHRlclxuICAgIHRoaXMuc2hvd2VyVGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMuc2hvd2VyVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5zaG93ZXJUaW1lciA9IDAuMTQ7XG4gICAgICB0aGlzLnNwYXduT3ZlcmhlYWRTaG93ZXIoMTIpO1xuICAgIH1cblxuICAgIC8vIEV4cGFuZGluZyBiZWF0IHB1bHNlIHJpbmdcbiAgICB0aGlzLnB1bHNlVGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMucHVsc2VUaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLnB1bHNlVGltZXIgPSAxLjI1O1xuICAgICAgdGhpcy50cmlnZ2VyUHVsc2VSaW5nKCk7XG4gICAgfVxuXG4gICAgLy8gQW5pbWF0ZSBnbG93aW5nIHN0YWdlIGZsb29yIHN0YXIgZW1ibGVtXG4gICAgY29uc3QgZmxvb3JHcm93ID0gTWF0aC5taW4oMSwgdGhpcy5maW5hbGVUaW1lIC8gMC40NSk7XG4gICAgY29uc3QgZWFzZU91dEJhY2sgPSAxIC0gTWF0aC5wb3coMSAtIGZsb29yR3JvdywgMyk7XG4gICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy5maW5hbGVUaW1lICogNS4yKSAqIDAuMDU7XG4gICAgdGhpcy5zdGFnZUZsb29yTWVzaC5zY2FsZS5zZXRTY2FsYXIoZWFzZU91dEJhY2sgKiBwdWxzZSk7XG4gICAgdGhpcy5zdGFnZUZsb29yTWVzaC5yb3RhdGlvbi56ID0gdGhpcy5maW5hbGVUaW1lICogMC40MjtcbiAgICB0aGlzLnN0YWdlRmxvb3JNYXQub3BhY2l0eSA9IDAuNzggKyBNYXRoLnNpbih0aGlzLmZpbmFsZVRpbWUgKiA2LjApICogMC4xNjtcblxuICAgIC8vIEFuaW1hdGUgZXhwYW5kaW5nIGJlYXQgcmluZ3NcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucHVsc2VSaW5ncy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgciA9IHRoaXMucHVsc2VSaW5nc1tpXTtcbiAgICAgIGlmICghci5hY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgci5hZ2UgKz0gZHQ7XG4gICAgICBpZiAoci5hZ2UgPj0gci5kdXJhdGlvbikge1xuICAgICAgICByLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICByLm1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHUgPSByLmFnZSAvIHIuZHVyYXRpb247XG4gICAgICBjb25zdCBzY2FsZSA9IDAuNTUgKyB1ICogNC4yO1xuICAgICAgci5tZXNoLnNjYWxlLnNldFNjYWxhcihzY2FsZSk7XG4gICAgICByLm1hdC5vcGFjaXR5ID0gKDEgLSB1KSAqICgxIC0gdSkgKiAwLjc1O1xuICAgIH1cblxuICAgIC8vIEFuaW1hdGUgc3dlZXBpbmcgY29uY2VydCBzcG90bGlnaHRzXG4gICAgY29uc3QgYmVhbUZhZGVJbiA9IE1hdGgubWluKDEsIHRoaXMuZmluYWxlVGltZSAvIDAuNSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNwb3RsaWdodHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwb3RsaWdodHNbaV07XG4gICAgICBjb25zdCBzd2VlcCA9IE1hdGguc2luKHRoaXMuZmluYWxlVGltZSAqIHMuc3dlZXBGcmVxICsgcy5waGFzZSkgKiBzLnN3ZWVwQW1wO1xuICAgICAgY29uc3Qgc3dheVogPSBNYXRoLmNvcyh0aGlzLmZpbmFsZVRpbWUgKiAocy5zd2VlcEZyZXEgKiAwLjc1KSArIHMucGhhc2UpICogMC4xNDtcbiAgICAgIHMucGl2b3Qucm90YXRpb24uc2V0KHMuYmFzZVlhdyArIHN3YXlaLCAwLCBzLmJhc2VQaXRjaCArIHN3ZWVwKTtcbiAgICAgIHMubWF0Lm9wYWNpdHkgPSBiZWFtRmFkZUluICogKDAuMjQgKyAwLjEwICogTWF0aC5zaW4odGhpcy5maW5hbGVUaW1lICogMy44ICsgcy5waGFzZSkpO1xuICAgIH1cblxuICAgIC8vIEdlbnRsZSB3YXJtLXBpbmsgY29uY2VydCBhY2NlbnQgbGlnaHQgKGtlcHQgc3VidGxlIHNvIGNlbC1zaGFkZWQgY29sb3JzIHN0YXkgcmljaCAmIHZpYnJhbnQpXG4gICAgY29uc3QgYmVhdCA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZmluYWxlVGltZSAqIDYuMik7XG4gICAgdGhpcy5zdGFnZUxpZ2h0LmludGVuc2l0eSA9IDMuMiArIGJlYXQgKiAyLjI7XG4gICAgdGhpcy5zdGFnZUxpZ2h0LmNvbG9yLnNldEhTTCgoMC45MiArIE1hdGguc2luKHRoaXMuZmluYWxlVGltZSAqIDAuOCkgKiAwLjA4ICsgMSkgJSAxLCAwLjc1LCAwLjcyKTtcblxuICAgIC8vIFVwZGF0ZSBhbGwgNCBpbnN0YW5jZWQgcGFydGljbGUgcG9vbHNcbiAgICB0aGlzLnVwZGF0ZVBvb2wodGhpcy5jb25mZXR0aVBvb2wsIHRoaXMuY29uZmV0dGlNZXNoLCBkdCwgZWxhcHNlZCk7XG4gICAgdGhpcy51cGRhdGVQb29sKHRoaXMuc3RhclBvb2wsIHRoaXMuc3Rhck1lc2gsIGR0LCBlbGFwc2VkKTtcbiAgICB0aGlzLnVwZGF0ZVBvb2wodGhpcy5zcGFya2xlUG9vbCwgdGhpcy5zcGFya2xlTWVzaCwgZHQsIGVsYXBzZWQpO1xuICAgIHRoaXMudXBkYXRlUG9vbCh0aGlzLnN0cmVhbWVyUG9vbCwgdGhpcy5zdHJlYW1lck1lc2gsIGR0LCBlbGFwc2VkKTtcblxuICAgIHJldHVybiBjYW5ub25GaXJlZDtcbiAgfVxufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEdMVEZMb2FkZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvbG9hZGVycy9HTFRGTG9hZGVyLmpzJztcbmltcG9ydCB7IENMSUZGX0NPTlNUQU5UUyB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgbWVyZ2VNZXNoZXNUb1ZlcnRleENvbG9yR2VvbWV0cnkgfSBmcm9tICcuL3dvcmxkJztcblxuY29uc3QgTU9MRV9DWUNMRV9QRVJJT0QgPSAyLjA7XG5jb25zdCBNT0xFX1RFTEVHUkFQSF9TVEFSVCA9IDEuMDtcbmNvbnN0IE1PTEVfUE9QX1NUQVJUID0gMS4zO1xuY29uc3QgTU9MRV9QT1BfRFVSQVRJT04gPSBNT0xFX0NZQ0xFX1BFUklPRCAtIE1PTEVfUE9QX1NUQVJUOyAvLyAwLjcwc1xuXG5jb25zdCBNQVhfU1BBUktMRVMgPSA5NjtcbmNvbnN0IFZJU0lCTEVfUkFOR0VfWSA9IDE4LjA7IC8vIERpc3RhbmNlIGN1bGwgc3BvdHMgZmFyIGFib3ZlL2JlbG93IHBsYXllciBjYW1lcmFcblxuaW50ZXJmYWNlIEdlbVRoZW1lIHtcbiAgY29sb3I6IG51bWJlcjtcbiAgcG9pbnRzOiBudW1iZXI7XG4gIHNjYWxlOiBudW1iZXI7XG59XG5cbmNvbnN0IEdFTV9USEVNRVM6IEdlbVRoZW1lW10gPSBbXG4gIHsgY29sb3I6IDB4MDBlNWZmLCBwb2ludHM6IDEwMCwgc2NhbGU6IDEuMCB9LCAvLyBDeWFuIHNhcHBoaXJlXG4gIHsgY29sb3I6IDB4ZmYyYTg1LCBwb2ludHM6IDEwMCwgc2NhbGU6IDEuMCB9LCAvLyBQaW5rIHJ1YnlcbiAgeyBjb2xvcjogMHgzNGQzOTksIHBvaW50czogMTAwLCBzY2FsZTogMS4wIH0sIC8vIEVtZXJhbGQgZ3JlZW5cbiAgeyBjb2xvcjogMHhmZmQ0MjYsIHBvaW50czogMjAwLCBzY2FsZTogMS4xOCB9LCAvLyBSYXJlIHN0YXIgZ29sZFxuXTtcblxuaW50ZXJmYWNlIFNwYXJrbGVQYXJ0aWNsZSB7XG4gIGFjdGl2ZTogYm9vbGVhbjtcbiAgcHg6IG51bWJlcjtcbiAgcHk6IG51bWJlcjtcbiAgcHo6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgdno6IG51bWJlcjtcbiAgcng6IG51bWJlcjtcbiAgcnk6IG51bWJlcjtcbiAgcno6IG51bWJlcjtcbiAgcnZ4OiBudW1iZXI7XG4gIHJ2eTogbnVtYmVyO1xuICBydno6IG51bWJlcjtcbiAgYmFzZVNjYWxlOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvckhleDogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdlbU1vbGVTcG90IHtcbiAgaWQ6IG51bWJlcjtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHBvaW50czogbnVtYmVyO1xuICBjb2xvckhleDogbnVtYmVyO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgc3RhdGU6ICdnZW0nIHwgJ21vbGVfdHJhcCc7XG4gIGN5Y2xlVGltZXI6IG51bWJlcjtcbiAgZW1lcmdlQW1vdW50OiBudW1iZXI7XG4gIHBvcFNvdW5kUGxheWVkOiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgR2VtTW9sZU1hbmFnZXIge1xuICBwdWJsaWMgcmVhZG9ubHkgc3BvdHM6IEdlbU1vbGVTcG90W10gPSBbXTtcbiAgcHJpdmF0ZSByZWFkb25seSBncm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IGR1bW15ID0gbmV3IFRIUkVFLk9iamVjdDNEKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgdG1wQ29sb3IgPSBuZXcgVEhSRUUuQ29sb3IoKTtcblxuICAvLyBJbnN0YW5jZWQgbWVzaGVzICg2IGRyYXcgY2FsbHMgdG90YWwgZm9yIEFMTCAyMiBnZW1zLCBoYWxvcywgYnVycm93cywgd2FybmluZyByaW5ncywgYW5kIG1vbGVzISlcbiAgcHJpdmF0ZSBnZW1JbnN0YW5jZWQ6IFRIUkVFLkluc3RhbmNlZE1lc2ggfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBoYWxvSW5zdGFuY2VkOiBUSFJFRS5JbnN0YW5jZWRNZXNoIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG9sZUluc3RhbmNlZDogVEhSRUUuSW5zdGFuY2VkTWVzaCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJpbUluc3RhbmNlZDogVEhSRUUuSW5zdGFuY2VkTWVzaCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHdhcm5SaW5nSW5zdGFuY2VkOiBUSFJFRS5JbnN0YW5jZWRNZXNoIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbW9sZUluc3RhbmNlZDogVEhSRUUuSW5zdGFuY2VkTWVzaCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgc3BhcmtsZUluc3RhbmNlZDogVEhSRUUuSW5zdGFuY2VkTWVzaDtcbiAgcHJpdmF0ZSBzcGFya2xlUG9vbDogU3BhcmtsZVBhcnRpY2xlW10gPSBbXTtcblxuICBwcml2YXRlIF9nZW1zQ29sbGVjdGVkID0gMDtcbiAgcHJpdmF0ZSBfYWN0aXZlUG9wcGVkTW9sZXMgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBUSFJFRS5TY2VuZSkge1xuICAgIHNjZW5lLmFkZCh0aGlzLmdyb3VwKTtcblxuICAgIC8vIEluc3RhbmNlZCBzcGFya2xlIGJ1cnN0IHBvb2wgKDEgZHJhdyBjYWxsLCBoaWRkZW4gd2hlbiBlbXB0eSlcbiAgICBjb25zdCBzcGFya2xlR2VvID0gbmV3IFRIUkVFLk9jdGFoZWRyb25HZW9tZXRyeSgwLjEyLCAwKTtcbiAgICBjb25zdCBzcGFya2xlTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4ZmZmZmZmIH0pO1xuICAgIHRoaXMuc3BhcmtsZUluc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKHNwYXJrbGVHZW8sIHNwYXJrbGVNYXQsIE1BWF9TUEFSS0xFUyk7XG4gICAgdGhpcy5zcGFya2xlSW5zdGFuY2VkLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNwYXJrbGVJbnN0YW5jZWQuY291bnQgPSAwO1xuICAgIHRoaXMuc3BhcmtsZUluc3RhbmNlZC52aXNpYmxlID0gZmFsc2U7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IE1BWF9TUEFSS0xFUzsgaSsrKSB7XG4gICAgICB0aGlzLnRtcENvbG9yLnNldEhleCgweGZmZDQyNik7XG4gICAgICB0aGlzLnNwYXJrbGVJbnN0YW5jZWQuc2V0Q29sb3JBdChpLCB0aGlzLnRtcENvbG9yKTtcbiAgICAgIHRoaXMuc3BhcmtsZVBvb2wucHVzaCh7XG4gICAgICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgICAgIHB4OiAwLCBweTogMCwgcHo6IDAsXG4gICAgICAgIHZ4OiAwLCB2eTogMCwgdno6IDAsXG4gICAgICAgIHJ4OiAwLCByeTogMCwgcno6IDAsXG4gICAgICAgIHJ2eDogMCwgcnZ5OiAwLCBydno6IDAsXG4gICAgICAgIGJhc2VTY2FsZTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC42LFxuICAgICAgICBjb2xvckhleDogMHhmZmQ0MjYsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3BhcmtsZUluc3RhbmNlZC5pbnN0YW5jZUNvbG9yKSB7XG4gICAgICB0aGlzLnNwYXJrbGVJbnN0YW5jZWQuaW5zdGFuY2VDb2xvci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgfVxuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuc3BhcmtsZUluc3RhbmNlZCk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgbG9hZChsb2FkZXI6IEdMVEZMb2FkZXIsIGdyYWRpZW50TWFwOiBUSFJFRS5EYXRhVGV4dHVyZSk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IFtnZW1HbHRmLCBtb2xlR2x0Zl0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICBsb2FkZXIubG9hZEFzeW5jKCdhc3NldHMvbW9kZWxzL2dlbS5nbGInKSxcbiAgICAgIGxvYWRlci5sb2FkQXN5bmMoJ2Fzc2V0cy9tb2RlbHMvbW9sZS5nbGInKSxcbiAgICBdKTtcblxuICAgIC8vIERldGVybWluaXN0aWMsIHNjZW5pYywgd2VsbC1zcGFjZWQgZ2VtIHBvc2l0aW9ucyBhY3Jvc3MgdGhlIDkwbSBjbGlmZiB3YWxsXG4gICAgY29uc3QgbGF5b3V0Q29vcmRzOiBBcnJheTxbbnVtYmVyLCBudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgICAgLy8gW3gsIHksIHRoZW1lSW5kZXhdXG4gICAgICBbMC4wLCAyLjcsIDBdLFxuICAgICAgWy0xLjksIDQuNSwgMV0sXG4gICAgICBbMi4xLCA2LjIsIDJdLFxuICAgICAgWy0wLjQsIDguMiwgMF0sXG4gICAgICBbMi44LCAxMC4xLCAzXSwgLy8gR29sZFxuICAgICAgWy0yLjcsIDExLjgsIDFdLFxuICAgICAgWzAuNiwgMTMuNywgMl0sXG4gICAgICBbLTEuNSwgMTUuNiwgMF0sXG4gICAgICBbMi40LCAxNy41LCAxXSxcbiAgICAgIFstMC4yLCAxOS40LCAzXSwgLy8gR29sZFxuICAgICAgWy0zLjEsIDIxLjMsIDJdLFxuICAgICAgWzEuNCwgMjMuMSwgMF0sXG4gICAgICBbLTEuOCwgMjUuMCwgMV0sXG4gICAgICBbMi45LCAyNi45LCAyXSxcbiAgICAgIFswLjAsIDI4LjgsIDNdLCAvLyBHb2xkXG4gICAgICBbLTIuNSwgMzAuNywgMF0sXG4gICAgICBbMS44LCAzMi41LCAxXSxcbiAgICAgIFstMC43LCAzNC40LCAyXSxcbiAgICAgIFsyLjYsIDM2LjIsIDBdLFxuICAgICAgWy0yLjQsIDM4LjEsIDNdLCAvLyBHb2xkXG4gICAgICBbMC44LCA0MC4wLCAxXSxcbiAgICAgIFstMC45LCA0Mi4xLCAyXSxcbiAgICAgIFsyLjIsIDQ0LjIsIDBdLFxuICAgICAgWy0yLjEsIDQ2LjIsIDFdLFxuICAgICAgWzAuMywgNDguMiwgM10sIC8vIEdvbGRcbiAgICAgIFszLjAsIDUwLjIsIDJdLFxuICAgICAgWy0xLjQsIDUyLjIsIDBdLFxuICAgICAgWzEuOSwgNTQuMiwgMV0sXG4gICAgICBbLTIuOSwgNTYuMiwgMl0sXG4gICAgICBbLTAuMSwgNTguMiwgM10sIC8vIEdvbGRcbiAgICAgIFsyLjUsIDYwLjIsIDBdLFxuICAgICAgWy0xLjcsIDYyLjIsIDFdLFxuICAgICAgWzAuOSwgNjQuMiwgMl0sXG4gICAgICBbLTIuOCwgNjYuMiwgMF0sXG4gICAgICBbMi4zLCA2OC4yLCAzXSwgLy8gR29sZFxuICAgICAgWy0wLjYsIDcwLjIsIDFdLFxuICAgICAgWzIuOSwgNzIuMiwgMl0sXG4gICAgICBbLTIuMiwgNzQuMiwgMF0sXG4gICAgICBbMS4yLCA3Ni4yLCAxXSxcbiAgICAgIFstMC4zLCA3OC4yLCAzXSwgLy8gR29sZFxuICAgICAgWy0zLjAsIDgwLjIsIDJdLFxuICAgICAgWzIuNCwgODIuMiwgMF0sXG4gICAgICBbLTEuNSwgODQuMywgMV0sXG4gICAgICBbMC43LCA4Ni41LCAzXSwgLy8gRmluYWwgc3VtbWl0IEdvbGRcbiAgICBdO1xuICAgIGNvbnN0IG1heFNwb3RzID0gbGF5b3V0Q29vcmRzLmxlbmd0aDtcblxuICAgIC8vIEV4dHJhY3Qgc2luZ2xlIGdlbSBnZW9tZXRyeSAoYmFrZSBzY2VuZSB0cmFuc2Zvcm0pXG4gICAgY29uc3QgZ2VtTWVzaGVzOiBUSFJFRS5NZXNoW10gPSBbXTtcbiAgICBnZW1HbHRmLnNjZW5lLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgIGlmICgob2JqIGFzIFRIUkVFLk1lc2gpLmlzTWVzaCkgZ2VtTWVzaGVzLnB1c2gob2JqIGFzIFRIUkVFLk1lc2gpO1xuICAgIH0pO1xuICAgIGNvbnN0IGdlbUdlbyA9XG4gICAgICBtZXJnZU1lc2hlc1RvVmVydGV4Q29sb3JHZW9tZXRyeShnZW1NZXNoZXMsIGdlbUdsdGYuc2NlbmUpID8/XG4gICAgICBuZXcgVEhSRUUuT2N0YWhlZHJvbkdlb21ldHJ5KDAuMzIsIDApO1xuICAgIC8vIFN0cmlwIHZlcnRleCBjb2xvciBvbiBnZW0gc28gcGVyLWluc3RhbmNlIGNvbG9yIHRpbnRzIGNsZWFubHlcbiAgICBnZW1HZW8uZGVsZXRlQXR0cmlidXRlKCdjb2xvcicpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZ2VtTWVzaGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBnZW1NZXNoZXNbaV0uZ2VvbWV0cnkuZGlzcG9zZSgpO1xuICAgICAgY29uc3QgbWF0ID0gZ2VtTWVzaGVzW2ldLm1hdGVyaWFsO1xuICAgICAgaWYgKEFycmF5LmlzQXJyYXkobWF0KSkgbWF0LmZvckVhY2goKG0pID0+IG0uZGlzcG9zZSgpKTtcbiAgICAgIGVsc2UgbWF0Py5kaXNwb3NlKCk7XG4gICAgfVxuXG4gICAgLy8gTWVyZ2UgYWxsIDIyIHN1Yi1tZXNoZXMgb2YgbW9sZS5nbGIgaW50byAxIHNpbmdsZSB2ZXJ0ZXgtY29sb3JlZCBnZW9tZXRyeSFcbiAgICBjb25zdCBtb2xlTWVzaGVzOiBUSFJFRS5NZXNoW10gPSBbXTtcbiAgICBtb2xlR2x0Zi5zY2VuZS50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICBpZiAoKG9iaiBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIG1vbGVNZXNoZXMucHVzaChvYmogYXMgVEhSRUUuTWVzaCk7XG4gICAgfSk7XG4gICAgY29uc3QgbW9sZUdlbyA9XG4gICAgICBtZXJnZU1lc2hlc1RvVmVydGV4Q29sb3JHZW9tZXRyeShtb2xlTWVzaGVzLCBtb2xlR2x0Zi5zY2VuZSkgPz9cbiAgICAgIG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgwLjM1LCAxMCwgOCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBtb2xlTWVzaGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBtb2xlTWVzaGVzW2ldLmdlb21ldHJ5LmRpc3Bvc2UoKTtcbiAgICAgIGNvbnN0IG1hdCA9IG1vbGVNZXNoZXNbaV0ubWF0ZXJpYWw7XG4gICAgICBpZiAoQXJyYXkuaXNBcnJheShtYXQpKSBtYXQuZm9yRWFjaCgobSkgPT4gbS5kaXNwb3NlKCkpO1xuICAgICAgZWxzZSBtYXQ/LmRpc3Bvc2UoKTtcbiAgICB9XG5cbiAgICAvLyBJbnN0YW5jZWQgR2VtcyAoMSBkcmF3IGNhbGwpXG4gICAgY29uc3QgZ2VtTWF0ID0gbmV3IFRIUkVFLk1lc2hUb29uTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmZmZmZmLFxuICAgICAgZW1pc3NpdmU6IDB4MzM0MTU1LFxuICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IDAuMzUsXG4gICAgICBncmFkaWVudE1hcCxcbiAgICB9KTtcbiAgICB0aGlzLmdlbUluc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKGdlbUdlbywgZ2VtTWF0LCBtYXhTcG90cyk7XG4gICAgdGhpcy5nZW1JbnN0YW5jZWQuZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgIHRoaXMuZ2VtSW5zdGFuY2VkLmNvdW50ID0gMDtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLmdlbUluc3RhbmNlZCk7XG5cbiAgICAvLyBJbnN0YW5jZWQgSGFsb3MgKDEgZHJhdyBjYWxsKVxuICAgIGNvbnN0IGhhbG9HZW8gPSBuZXcgVEhSRUUuVG9ydXNHZW9tZXRyeSgwLjQyLCAwLjAzMiwgNiwgMTYpO1xuICAgIGNvbnN0IGhhbG9NYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmZmZmZmLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjY1LFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG4gICAgdGhpcy5oYWxvSW5zdGFuY2VkID0gbmV3IFRIUkVFLkluc3RhbmNlZE1lc2goaGFsb0dlbywgaGFsb01hdCwgbWF4U3BvdHMpO1xuICAgIHRoaXMuaGFsb0luc3RhbmNlZC5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5oYWxvSW5zdGFuY2VkLmNvdW50ID0gMDtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLmhhbG9JbnN0YW5jZWQpO1xuXG4gICAgLy8gSW5zdGFuY2VkIEJ1cnJvdyBIb2xlcyAmIFJpbXMgKDIgZHJhdyBjYWxscylcbiAgICBjb25zdCBob2xlR2VvID0gbmV3IFRIUkVFLkNpcmNsZUdlb21ldHJ5KDAuNDIsIDE0KTtcbiAgICBjb25zdCBob2xlTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4MWExMDBjIH0pO1xuICAgIHRoaXMuaG9sZUluc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKGhvbGVHZW8sIGhvbGVNYXQsIG1heFNwb3RzKTtcbiAgICB0aGlzLmhvbGVJbnN0YW5jZWQuZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgIHRoaXMuaG9sZUluc3RhbmNlZC5jb3VudCA9IDA7XG4gICAgdGhpcy5ob2xlSW5zdGFuY2VkLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLmhvbGVJbnN0YW5jZWQpO1xuXG4gICAgY29uc3QgcmltR2VvID0gbmV3IFRIUkVFLlRvcnVzR2VvbWV0cnkoMC40MywgMC4xMCwgNiwgMTQpO1xuICAgIGNvbnN0IHJpbU1hdCA9IG5ldyBUSFJFRS5NZXNoVG9vbk1hdGVyaWFsKHsgY29sb3I6IDB4OGI1YTNjLCBncmFkaWVudE1hcCB9KTtcbiAgICB0aGlzLnJpbUluc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKHJpbUdlbywgcmltTWF0LCBtYXhTcG90cyk7XG4gICAgdGhpcy5yaW1JbnN0YW5jZWQuZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgIHRoaXMucmltSW5zdGFuY2VkLmNvdW50ID0gMDtcbiAgICB0aGlzLnJpbUluc3RhbmNlZC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5yaW1JbnN0YW5jZWQpO1xuXG4gICAgLy8gSW5zdGFuY2VkIFdhcm5pbmcgUmluZ3MgKDEgZHJhdyBjYWxsKVxuICAgIGNvbnN0IHdhcm5SaW5nR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjQ4LCAwLjY0LCAxNik7XG4gICAgY29uc3Qgd2FyblJpbmdNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmYyYjRhLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjgyLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG4gICAgdGhpcy53YXJuUmluZ0luc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKHdhcm5SaW5nR2VvLCB3YXJuUmluZ01hdCwgbWF4U3BvdHMpO1xuICAgIHRoaXMud2FyblJpbmdJbnN0YW5jZWQuZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgIHRoaXMud2FyblJpbmdJbnN0YW5jZWQuY291bnQgPSAwO1xuICAgIHRoaXMud2FyblJpbmdJbnN0YW5jZWQudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMud2FyblJpbmdJbnN0YW5jZWQpO1xuXG4gICAgLy8gSW5zdGFuY2VkIE1vbGVzICgxIGRyYXcgY2FsbCBmb3IgQUxMIHZpc2libGUgbW9sZXMhKVxuICAgIGNvbnN0IG1vbGVNYXQgPSBuZXcgVEhSRUUuTWVzaFRvb25NYXRlcmlhbCh7IHZlcnRleENvbG9yczogdHJ1ZSwgZ3JhZGllbnRNYXAgfSk7XG4gICAgdGhpcy5tb2xlSW5zdGFuY2VkID0gbmV3IFRIUkVFLkluc3RhbmNlZE1lc2gobW9sZUdlbywgbW9sZU1hdCwgbWF4U3BvdHMpO1xuICAgIHRoaXMubW9sZUluc3RhbmNlZC5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5tb2xlSW5zdGFuY2VkLmNvdW50ID0gMDtcbiAgICB0aGlzLm1vbGVJbnN0YW5jZWQudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMubW9sZUluc3RhbmNlZCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxheW91dENvb3Jkcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgW3gsIHksIHRoZW1lSWR4XSA9IGxheW91dENvb3Jkc1tpXTtcbiAgICAgIGNvbnN0IHRoZW1lID0gR0VNX1RIRU1FU1t0aGVtZUlkeF07XG4gICAgICB0aGlzLnNwb3RzLnB1c2goe1xuICAgICAgICBpZDogaSArIDEsXG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHBvaW50czogdGhlbWUucG9pbnRzLFxuICAgICAgICBjb2xvckhleDogdGhlbWUuY29sb3IsXG4gICAgICAgIGJhc2VTY2FsZTogdGhlbWUuc2NhbGUsXG4gICAgICAgIHBoYXNlOiBpICogMC44NSxcbiAgICAgICAgc3RhdGU6ICdnZW0nLFxuICAgICAgICBjeWNsZVRpbWVyOiAwLFxuICAgICAgICBlbWVyZ2VBbW91bnQ6IDAsXG4gICAgICAgIHBvcFNvdW5kUGxheWVkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXNldCgpOiB2b2lkIHtcbiAgICB0aGlzLl9nZW1zQ29sbGVjdGVkID0gMDtcbiAgICB0aGlzLl9hY3RpdmVQb3BwZWRNb2xlcyA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNwb3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcG90c1tpXTtcbiAgICAgIHMuc3RhdGUgPSAnZ2VtJztcbiAgICAgIHMuY3ljbGVUaW1lciA9IDA7XG4gICAgICBzLmVtZXJnZUFtb3VudCA9IDA7XG4gICAgICBzLnBvcFNvdW5kUGxheWVkID0gZmFsc2U7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaG9sZUluc3RhbmNlZCkge1xuICAgICAgdGhpcy5ob2xlSW5zdGFuY2VkLmNvdW50ID0gMDtcbiAgICAgIHRoaXMuaG9sZUluc3RhbmNlZC52aXNpYmxlID0gZmFsc2U7XG4gICAgfVxuICAgIGlmICh0aGlzLnJpbUluc3RhbmNlZCkge1xuICAgICAgdGhpcy5yaW1JbnN0YW5jZWQuY291bnQgPSAwO1xuICAgICAgdGhpcy5yaW1JbnN0YW5jZWQudmlzaWJsZSA9IGZhbHNlO1xuICAgIH1cbiAgICBpZiAodGhpcy53YXJuUmluZ0luc3RhbmNlZCkge1xuICAgICAgdGhpcy53YXJuUmluZ0luc3RhbmNlZC5jb3VudCA9IDA7XG4gICAgICB0aGlzLndhcm5SaW5nSW5zdGFuY2VkLnZpc2libGUgPSBmYWxzZTtcbiAgICB9XG4gICAgaWYgKHRoaXMubW9sZUluc3RhbmNlZCkge1xuICAgICAgdGhpcy5tb2xlSW5zdGFuY2VkLmNvdW50ID0gMDtcbiAgICAgIHRoaXMubW9sZUluc3RhbmNlZC52aXNpYmxlID0gZmFsc2U7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNwYXJrbGVQb29sLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0aGlzLnNwYXJrbGVQb29sW2ldLmFjdGl2ZSA9IGZhbHNlO1xuICAgIH1cbiAgICB0aGlzLnNwYXJrbGVJbnN0YW5jZWQuY291bnQgPSAwO1xuICAgIHRoaXMuc3BhcmtsZUluc3RhbmNlZC52aXNpYmxlID0gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgZ2V0IHRvdGFsR2VtcygpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnNwb3RzLmxlbmd0aDtcbiAgfVxuXG4gIHB1YmxpYyBnZXQgZ2Vtc0NvbGxlY3RlZCgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLl9nZW1zQ29sbGVjdGVkO1xuICB9XG5cbiAgcHVibGljIGdldCBhY3RpdmVQb3BwZWRNb2xlcygpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLl9hY3RpdmVQb3BwZWRNb2xlcztcbiAgfVxuXG4gIHB1YmxpYyBzcGF3bkdlbVNwYXJrbGVzKHg6IG51bWJlciwgeTogbnVtYmVyLCB6OiBudW1iZXIsIGNvbG9ySGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBsZXQgc3Bhd25lZCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNwYXJrbGVQb29sLmxlbmd0aCAmJiBzcGF3bmVkIDwgMTg7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc3BhcmtsZVBvb2xbaV07XG4gICAgICBpZiAocC5hY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgcC5hY3RpdmUgPSB0cnVlO1xuICAgICAgcC5weCA9IHg7XG4gICAgICBwLnB5ID0geTtcbiAgICAgIHAucHogPSB6O1xuICAgICAgY29uc3QgYW5nbGUgPSAoc3Bhd25lZCAvIDE4KSAqIE1hdGguUEkgKiAyICsgTWF0aC5yYW5kb20oKSAqIDAuMzU7XG4gICAgICBjb25zdCBzcGVlZCA9IDIuMCArIE1hdGgucmFuZG9tKCkgKiAzLjI7XG4gICAgICBwLnZ4ID0gTWF0aC5jb3MoYW5nbGUpICogc3BlZWQ7XG4gICAgICBwLnZ5ID0gTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgKyAxLjI7XG4gICAgICBwLnZ6ID0gMS4wICsgTWF0aC5yYW5kb20oKSAqIDIuNDtcbiAgICAgIHAucnggPSBNYXRoLnJhbmRvbSgpICogNjtcbiAgICAgIHAucnkgPSBNYXRoLnJhbmRvbSgpICogNjtcbiAgICAgIHAucnogPSBNYXRoLnJhbmRvbSgpICogNjtcbiAgICAgIHAucnZ4ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQ7XG4gICAgICBwLnJ2eSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0O1xuICAgICAgcC5ydnogPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNDtcbiAgICAgIHAuYmFzZVNjYWxlID0gMC43ICsgTWF0aC5yYW5kb20oKSAqIDAuNzU7XG4gICAgICBwLmxpZmUgPSAwO1xuICAgICAgcC5tYXhMaWZlID0gMC40OCArIE1hdGgucmFuZG9tKCkgKiAwLjI1O1xuICAgICAgcC5jb2xvckhleCA9IHNwYXduZWQgJSAzID09PSAwID8gMHhmZmZmZmYgOiBjb2xvckhleDtcbiAgICAgIHNwYXduZWQrKztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNwYXJrbGVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBsZXQgYWN0aXZlQ291bnQgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zcGFya2xlUG9vbC5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc3BhcmtsZVBvb2xbaV07XG4gICAgICBpZiAoIXAuYWN0aXZlKSBjb250aW51ZTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC52eSAtPSA1LjIgKiBkdDtcbiAgICAgIHAucHggKz0gcC52eCAqIGR0O1xuICAgICAgcC5weSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnB6ICs9IHAudnogKiBkdDtcbiAgICAgIHAucnggKz0gcC5ydnggKiBkdDtcbiAgICAgIHAucnkgKz0gcC5ydnkgKiBkdDtcbiAgICAgIHAucnogKz0gcC5ydnogKiBkdDtcbiAgICAgIGNvbnN0IHMgPSBwLmJhc2VTY2FsZSAqIE1hdGgubWF4KDAuMDEsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgdGhpcy5kdW1teS5wb3NpdGlvbi5zZXQocC5weCwgcC5weSwgcC5weik7XG4gICAgICB0aGlzLmR1bW15LnJvdGF0aW9uLnNldChwLnJ4LCBwLnJ5LCBwLnJ6KTtcbiAgICAgIHRoaXMuZHVtbXkuc2NhbGUuc2V0U2NhbGFyKHMpO1xuICAgICAgdGhpcy5kdW1teS51cGRhdGVNYXRyaXgoKTtcbiAgICAgIHRoaXMuc3BhcmtsZUluc3RhbmNlZC5zZXRNYXRyaXhBdChhY3RpdmVDb3VudCwgdGhpcy5kdW1teS5tYXRyaXgpO1xuICAgICAgdGhpcy50bXBDb2xvci5zZXRIZXgocC5jb2xvckhleCk7XG4gICAgICB0aGlzLnNwYXJrbGVJbnN0YW5jZWQuc2V0Q29sb3JBdChhY3RpdmVDb3VudCwgdGhpcy50bXBDb2xvcik7XG4gICAgICBhY3RpdmVDb3VudCsrO1xuICAgIH1cbiAgICB0aGlzLnNwYXJrbGVJbnN0YW5jZWQuY291bnQgPSBhY3RpdmVDb3VudDtcbiAgICB0aGlzLnNwYXJrbGVJbnN0YW5jZWQudmlzaWJsZSA9IGFjdGl2ZUNvdW50ID4gMDtcbiAgICBpZiAoYWN0aXZlQ291bnQgPiAwKSB7XG4gICAgICB0aGlzLnNwYXJrbGVJbnN0YW5jZWQuaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgICAgaWYgKHRoaXMuc3BhcmtsZUluc3RhbmNlZC5pbnN0YW5jZUNvbG9yKSB7XG4gICAgICAgIHRoaXMuc3BhcmtsZUluc3RhbmNlZC5pbnN0YW5jZUNvbG9yLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKFxuICAgIGR0OiBudW1iZXIsXG4gICAgZWxhcHNlZDogbnVtYmVyLFxuICAgIGdhbWVwbGF5QWN0aXZlOiBib29sZWFuLFxuICAgIHBsYXllclg6IG51bWJlcixcbiAgICBwbGF5ZXJZOiBudW1iZXIsXG4gICAgb25HZW1Db2xsZWN0ZWQ6ICh4OiBudW1iZXIsIHk6IG51bWJlciwgcG9pbnRzOiBudW1iZXIsIGNvbG9ySGV4OiBudW1iZXIpID0+IHZvaWQsXG4gICAgb25Nb2xlUG9wOiAoKSA9PiB2b2lkLFxuICAgIG9uTW9sZUhpdDogKCkgPT4gdm9pZCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcGxheWVyQ2VudGVyWSA9IHBsYXllclkgKyAwLjg1O1xuICAgIGxldCBnZW1Db3VudCA9IDA7XG4gICAgbGV0IGJ1cnJvd0NvdW50ID0gMDtcbiAgICBsZXQgd2FybkNvdW50ID0gMDtcbiAgICBsZXQgbW9sZUNvdW50ID0gMDtcbiAgICBsZXQgcG9wcGVkTW9sZXMgPSAwO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNwb3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcG90c1tpXTtcbiAgICAgIGNvbnN0IGRpc3RZID0gTWF0aC5hYnMocy55IC0gcGxheWVyWSk7XG4gICAgICBjb25zdCBpblZpZXcgPSBkaXN0WSA8PSBWSVNJQkxFX1JBTkdFX1k7XG5cbiAgICAgIGlmIChzLnN0YXRlID09PSAnZ2VtJykge1xuICAgICAgICAvLyBDaGVjayBwaWNrdXAgY29sbGlzaW9uIHdpdGggcGxheWVyIChvbmx5IHdoZW4gY2xvc2UpXG4gICAgICAgIGlmIChnYW1lcGxheUFjdGl2ZSAmJiBkaXN0WSA8IDIuMikge1xuICAgICAgICAgIGNvbnN0IGR4ID0gcy54IC0gcGxheWVyWDtcbiAgICAgICAgICBjb25zdCBkeSA9IHMueSAtIHBsYXllckNlbnRlclk7XG4gICAgICAgICAgY29uc3QgcGlja3VwUmFkaXVzID0gMC44ODtcbiAgICAgICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPCBwaWNrdXBSYWRpdXMgKiBwaWNrdXBSYWRpdXMpIHtcbiAgICAgICAgICAgIHMuc3RhdGUgPSAnbW9sZV90cmFwJztcbiAgICAgICAgICAgIHMuY3ljbGVUaW1lciA9IDA7XG4gICAgICAgICAgICBzLmVtZXJnZUFtb3VudCA9IDA7XG4gICAgICAgICAgICBzLnBvcFNvdW5kUGxheWVkID0gZmFsc2U7XG4gICAgICAgICAgICB0aGlzLl9nZW1zQ29sbGVjdGVkKys7XG5cbiAgICAgICAgICAgIHRoaXMuc3Bhd25HZW1TcGFya2xlcyhzLngsIHMueSwgQ0xJRkZfQ09OU1RBTlRTLlBMQVlFUl9aICsgMC4xMiwgcy5jb2xvckhleCk7XG4gICAgICAgICAgICBvbkdlbUNvbGxlY3RlZChzLngsIHMueSwgcy5wb2ludHMsIHMuY29sb3JIZXgpO1xuICAgICAgICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIHJlbmRlciBuZXdseSBjcmVhdGVkIGJ1cnJvdyBiZWxvd1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChzLnN0YXRlID09PSAnZ2VtJykge1xuICAgICAgICAgIGlmIChpblZpZXcgJiYgdGhpcy5nZW1JbnN0YW5jZWQgJiYgdGhpcy5oYWxvSW5zdGFuY2VkKSB7XG4gICAgICAgICAgICBjb25zdCBib2JZID0gcy55ICsgTWF0aC5zaW4oZWxhcHNlZCAqIDMuMiArIHMucGhhc2UpICogMC4xMTtcbiAgICAgICAgICAgIGNvbnN0IHogPSBDTElGRl9DT05TVEFOVFMuUExBWUVSX1ogKyAwLjA0O1xuXG4gICAgICAgICAgICB0aGlzLmR1bW15LnBvc2l0aW9uLnNldChzLngsIGJvYlksIHopO1xuICAgICAgICAgICAgdGhpcy5kdW1teS5yb3RhdGlvbi5zZXQoMCwgZWxhcHNlZCAqIDIuMyArIHMucGhhc2UsIDApO1xuICAgICAgICAgICAgdGhpcy5kdW1teS5zY2FsZS5zZXRTY2FsYXIocy5iYXNlU2NhbGUpO1xuICAgICAgICAgICAgdGhpcy5kdW1teS51cGRhdGVNYXRyaXgoKTtcbiAgICAgICAgICAgIHRoaXMuZ2VtSW5zdGFuY2VkLnNldE1hdHJpeEF0KGdlbUNvdW50LCB0aGlzLmR1bW15Lm1hdHJpeCk7XG4gICAgICAgICAgICB0aGlzLnRtcENvbG9yLnNldEhleChzLmNvbG9ySGV4KTtcbiAgICAgICAgICAgIHRoaXMuZ2VtSW5zdGFuY2VkLnNldENvbG9yQXQoZ2VtQ291bnQsIHRoaXMudG1wQ29sb3IpO1xuXG4gICAgICAgICAgICBjb25zdCBwdWxzZSA9IDAuOTQgKyBNYXRoLnNpbihlbGFwc2VkICogNC41ICsgcy5waGFzZSkgKiAwLjA4O1xuICAgICAgICAgICAgdGhpcy5kdW1teS5yb3RhdGlvbi5zZXQoMCwgMCwgLWVsYXBzZWQgKiAxLjggKyBzLnBoYXNlKTtcbiAgICAgICAgICAgIHRoaXMuZHVtbXkuc2NhbGUuc2V0U2NhbGFyKHB1bHNlICogcy5iYXNlU2NhbGUpO1xuICAgICAgICAgICAgdGhpcy5kdW1teS51cGRhdGVNYXRyaXgoKTtcbiAgICAgICAgICAgIHRoaXMuaGFsb0luc3RhbmNlZC5zZXRNYXRyaXhBdChnZW1Db3VudCwgdGhpcy5kdW1teS5tYXRyaXgpO1xuICAgICAgICAgICAgdGhpcy5oYWxvSW5zdGFuY2VkLnNldENvbG9yQXQoZ2VtQ291bnQsIHRoaXMudG1wQ29sb3IpO1xuICAgICAgICAgICAgZ2VtQ291bnQrKztcbiAgICAgICAgICB9XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gLS0tLSBNb2xlIFRyYXAgMi1TZWNvbmQgQ3ljbGUgLS0tLVxuICAgICAgaWYgKGdhbWVwbGF5QWN0aXZlKSB7XG4gICAgICAgIHMuY3ljbGVUaW1lciArPSBkdDtcbiAgICAgICAgaWYgKHMuY3ljbGVUaW1lciA+PSBNT0xFX0NZQ0xFX1BFUklPRCkge1xuICAgICAgICAgIHMuY3ljbGVUaW1lciAtPSBNT0xFX0NZQ0xFX1BFUklPRDtcbiAgICAgICAgICBzLnBvcFNvdW5kUGxheWVkID0gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgbGV0IGJ4ID0gcy54O1xuICAgICAgbGV0IGJ5ID0gcy55O1xuICAgICAgY29uc3QgYnogPSBDTElGRl9DT05TVEFOVFMuQ0xJRkZfWiArIDAuMDM7XG5cbiAgICAgIGlmIChzLmN5Y2xlVGltZXIgPCBNT0xFX1RFTEVHUkFQSF9TVEFSVCkge1xuICAgICAgICBzLmVtZXJnZUFtb3VudCA9IDA7XG4gICAgICB9IGVsc2UgaWYgKHMuY3ljbGVUaW1lciA8IE1PTEVfUE9QX1NUQVJUKSB7XG4gICAgICAgIGNvbnN0IHRQcm9nID0gKHMuY3ljbGVUaW1lciAtIE1PTEVfVEVMRUdSQVBIX1NUQVJUKSAvIChNT0xFX1BPUF9TVEFSVCAtIE1PTEVfVEVMRUdSQVBIX1NUQVJUKTtcbiAgICAgICAgcy5lbWVyZ2VBbW91bnQgPSAwO1xuXG4gICAgICAgIGlmIChpblZpZXcpIHtcbiAgICAgICAgICBieCA9IHMueCArIE1hdGguc2luKGVsYXBzZWQgKiA1OCArIHMucGhhc2UpICogMC4wNDU7XG4gICAgICAgICAgYnkgPSBzLnkgKyBNYXRoLmNvcyhlbGFwc2VkICogNTIgKyBzLnBoYXNlKSAqIDAuMDM7XG5cbiAgICAgICAgICBpZiAodGhpcy53YXJuUmluZ0luc3RhbmNlZCkge1xuICAgICAgICAgICAgY29uc3QgcmluZ1NjYWxlID0gMC45MiArIE1hdGguc2luKHRQcm9nICogTWF0aC5QSSAqIDMpICogMC4xNjtcbiAgICAgICAgICAgIHRoaXMuZHVtbXkucG9zaXRpb24uc2V0KGJ4LCBieSwgYnogKyAwLjA1KTtcbiAgICAgICAgICAgIHRoaXMuZHVtbXkucm90YXRpb24uc2V0KDAsIDAsIDApO1xuICAgICAgICAgICAgdGhpcy5kdW1teS5zY2FsZS5zZXRTY2FsYXIocmluZ1NjYWxlKTtcbiAgICAgICAgICAgIHRoaXMuZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICAgICAgICB0aGlzLndhcm5SaW5nSW5zdGFuY2VkLnNldE1hdHJpeEF0KHdhcm5Db3VudCsrLCB0aGlzLmR1bW15Lm1hdHJpeCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKHRoaXMubW9sZUluc3RhbmNlZCkge1xuICAgICAgICAgICAgdGhpcy5kdW1teS5wb3NpdGlvbi5zZXQoYngsIGJ5LCBieiAtIDAuMjIgKyB0UHJvZyAqIDAuMTQpO1xuICAgICAgICAgICAgdGhpcy5kdW1teS5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgICAgICAgICB0aGlzLmR1bW15LnNjYWxlLnNldFNjYWxhcigwLjU1ICsgdFByb2cgKiAwLjIpO1xuICAgICAgICAgICAgdGhpcy5kdW1teS51cGRhdGVNYXRyaXgoKTtcbiAgICAgICAgICAgIHRoaXMubW9sZUluc3RhbmNlZC5zZXRNYXRyaXhBdChtb2xlQ291bnQrKywgdGhpcy5kdW1teS5tYXRyaXgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgcG9wRWxhcHNlZCA9IHMuY3ljbGVUaW1lciAtIE1PTEVfUE9QX1NUQVJUO1xuICAgICAgICBjb25zdCBpblRpbWUgPSAwLjEyO1xuICAgICAgICBjb25zdCBvdXRUaW1lID0gMC4xNDtcbiAgICAgICAgbGV0IGVtZXJnZSA9IDE7XG4gICAgICAgIGlmIChwb3BFbGFwc2VkIDwgaW5UaW1lKSB7XG4gICAgICAgICAgY29uc3QgdSA9IHBvcEVsYXBzZWQgLyBpblRpbWU7XG4gICAgICAgICAgZW1lcmdlID0gMSAtICgxIC0gdSkgKiAoMSAtIHUpO1xuICAgICAgICB9IGVsc2UgaWYgKHBvcEVsYXBzZWQgPiBNT0xFX1BPUF9EVVJBVElPTiAtIG91dFRpbWUpIHtcbiAgICAgICAgICBjb25zdCB1ID0gTWF0aC5tYXgoMCwgKE1PTEVfUE9QX0RVUkFUSU9OIC0gcG9wRWxhcHNlZCkgLyBvdXRUaW1lKTtcbiAgICAgICAgICBlbWVyZ2UgPSB1ICogdTtcbiAgICAgICAgfVxuICAgICAgICBzLmVtZXJnZUFtb3VudCA9IGVtZXJnZTtcbiAgICAgICAgaWYgKGVtZXJnZSA+IDAuMzUpIHBvcHBlZE1vbGVzKys7XG5cbiAgICAgICAgaWYgKCFzLnBvcFNvdW5kUGxheWVkICYmIGdhbWVwbGF5QWN0aXZlKSB7XG4gICAgICAgICAgcy5wb3BTb3VuZFBsYXllZCA9IHRydWU7XG4gICAgICAgICAgaWYgKGRpc3RZIDwgMTEuNSkge1xuICAgICAgICAgICAgb25Nb2xlUG9wKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGluVmlldykge1xuICAgICAgICAgIGlmICh0aGlzLndhcm5SaW5nSW5zdGFuY2VkKSB7XG4gICAgICAgICAgICB0aGlzLmR1bW15LnBvc2l0aW9uLnNldChieCwgYnksIGJ6ICsgMC4wNSk7XG4gICAgICAgICAgICB0aGlzLmR1bW15LnJvdGF0aW9uLnNldCgwLCAwLCAwKTtcbiAgICAgICAgICAgIHRoaXMuZHVtbXkuc2NhbGUuc2V0U2NhbGFyKDEuMDYgKyBNYXRoLnNpbihlbGFwc2VkICogMjYpICogMC4wOCk7XG4gICAgICAgICAgICB0aGlzLmR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgICAgICAgICAgdGhpcy53YXJuUmluZ0luc3RhbmNlZC5zZXRNYXRyaXhBdCh3YXJuQ291bnQrKywgdGhpcy5kdW1teS5tYXRyaXgpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmICh0aGlzLm1vbGVJbnN0YW5jZWQgJiYgZW1lcmdlID4gMC4wMikge1xuICAgICAgICAgICAgdGhpcy5kdW1teS5wb3NpdGlvbi5zZXQoYngsIGJ5LCBieiArIFRIUkVFLk1hdGhVdGlscy5sZXJwKC0wLjIwLCAwLjQ4LCBlbWVyZ2UpKTtcbiAgICAgICAgICAgIHRoaXMuZHVtbXkucm90YXRpb24uc2V0KFxuICAgICAgICAgICAgICAwLFxuICAgICAgICAgICAgICBNYXRoLnNpbihlbGFwc2VkICogMTYgKyBzLnBoYXNlKSAqIDAuMTYsXG4gICAgICAgICAgICAgIE1hdGguc2luKGVsYXBzZWQgKiAyMiArIHMucGhhc2UpICogMC4xMixcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgICB0aGlzLmR1bW15LnNjYWxlLnNldFNjYWxhcigwLjY4ICsgMC4zNCAqIGVtZXJnZSk7XG4gICAgICAgICAgICB0aGlzLmR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgICAgICAgICAgdGhpcy5tb2xlSW5zdGFuY2VkLnNldE1hdHJpeEF0KG1vbGVDb3VudCsrLCB0aGlzLmR1bW15Lm1hdHJpeCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRGFtYWdlIGNoZWNrIHdoZW4gbW9sZSBpcyBwb3BwZWQgb3V0XG4gICAgICAgIGlmIChnYW1lcGxheUFjdGl2ZSAmJiBlbWVyZ2UgPiAwLjM1ICYmIGRpc3RZIDwgMi4yKSB7XG4gICAgICAgICAgY29uc3QgZHggPSBzLnggLSBwbGF5ZXJYO1xuICAgICAgICAgIGNvbnN0IGR5ID0gcy55IC0gcGxheWVyQ2VudGVyWTtcbiAgICAgICAgICBjb25zdCBoaXRSYWRpdXMgPSAwLjcwO1xuICAgICAgICAgIGlmIChkeCAqIGR4ICsgZHkgKiBkeSA8IGhpdFJhZGl1cyAqIGhpdFJhZGl1cykge1xuICAgICAgICAgICAgb25Nb2xlSGl0KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChpblZpZXcgJiYgdGhpcy5ob2xlSW5zdGFuY2VkICYmIHRoaXMucmltSW5zdGFuY2VkKSB7XG4gICAgICAgIHRoaXMuZHVtbXkucG9zaXRpb24uc2V0KGJ4LCBieSwgYnogKyAwLjAxKTtcbiAgICAgICAgdGhpcy5kdW1teS5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgICAgIHRoaXMuZHVtbXkuc2NhbGUuc2V0KDEsIDEsIDEpO1xuICAgICAgICB0aGlzLmR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgICAgICB0aGlzLmhvbGVJbnN0YW5jZWQuc2V0TWF0cml4QXQoYnVycm93Q291bnQsIHRoaXMuZHVtbXkubWF0cml4KTtcblxuICAgICAgICB0aGlzLmR1bW15LnBvc2l0aW9uLnNldChieCwgYnksIGJ6ICsgMC4wMyk7XG4gICAgICAgIHRoaXMuZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICAgIHRoaXMucmltSW5zdGFuY2VkLnNldE1hdHJpeEF0KGJ1cnJvd0NvdW50LCB0aGlzLmR1bW15Lm1hdHJpeCk7XG4gICAgICAgIGJ1cnJvd0NvdW50Kys7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5fYWN0aXZlUG9wcGVkTW9sZXMgPSBwb3BwZWRNb2xlcztcblxuICAgIGlmICh0aGlzLmdlbUluc3RhbmNlZCkge1xuICAgICAgdGhpcy5nZW1JbnN0YW5jZWQuY291bnQgPSBnZW1Db3VudDtcbiAgICAgIHRoaXMuZ2VtSW5zdGFuY2VkLnZpc2libGUgPSBnZW1Db3VudCA+IDA7XG4gICAgICBpZiAoZ2VtQ291bnQgPiAwKSB7XG4gICAgICAgIHRoaXMuZ2VtSW5zdGFuY2VkLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgICAgaWYgKHRoaXMuZ2VtSW5zdGFuY2VkLmluc3RhbmNlQ29sb3IpIHRoaXMuZ2VtSW5zdGFuY2VkLmluc3RhbmNlQ29sb3IubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAodGhpcy5oYWxvSW5zdGFuY2VkKSB7XG4gICAgICB0aGlzLmhhbG9JbnN0YW5jZWQuY291bnQgPSBnZW1Db3VudDtcbiAgICAgIHRoaXMuaGFsb0luc3RhbmNlZC52aXNpYmxlID0gZ2VtQ291bnQgPiAwO1xuICAgICAgaWYgKGdlbUNvdW50ID4gMCkge1xuICAgICAgICB0aGlzLmhhbG9JbnN0YW5jZWQuaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgICAgICBpZiAodGhpcy5oYWxvSW5zdGFuY2VkLmluc3RhbmNlQ29sb3IpIHRoaXMuaGFsb0luc3RhbmNlZC5pbnN0YW5jZUNvbG9yLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHRoaXMuaG9sZUluc3RhbmNlZCkge1xuICAgICAgdGhpcy5ob2xlSW5zdGFuY2VkLmNvdW50ID0gYnVycm93Q291bnQ7XG4gICAgICB0aGlzLmhvbGVJbnN0YW5jZWQudmlzaWJsZSA9IGJ1cnJvd0NvdW50ID4gMDtcbiAgICAgIGlmIChidXJyb3dDb3VudCA+IDApIHRoaXMuaG9sZUluc3RhbmNlZC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgfVxuICAgIGlmICh0aGlzLnJpbUluc3RhbmNlZCkge1xuICAgICAgdGhpcy5yaW1JbnN0YW5jZWQuY291bnQgPSBidXJyb3dDb3VudDtcbiAgICAgIHRoaXMucmltSW5zdGFuY2VkLnZpc2libGUgPSBidXJyb3dDb3VudCA+IDA7XG4gICAgICBpZiAoYnVycm93Q291bnQgPiAwKSB0aGlzLnJpbUluc3RhbmNlZC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgfVxuICAgIGlmICh0aGlzLndhcm5SaW5nSW5zdGFuY2VkKSB7XG4gICAgICB0aGlzLndhcm5SaW5nSW5zdGFuY2VkLmNvdW50ID0gd2FybkNvdW50O1xuICAgICAgdGhpcy53YXJuUmluZ0luc3RhbmNlZC52aXNpYmxlID0gd2FybkNvdW50ID4gMDtcbiAgICAgIGlmICh3YXJuQ291bnQgPiAwKSB0aGlzLndhcm5SaW5nSW5zdGFuY2VkLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKHRoaXMubW9sZUluc3RhbmNlZCkge1xuICAgICAgdGhpcy5tb2xlSW5zdGFuY2VkLmNvdW50ID0gbW9sZUNvdW50O1xuICAgICAgdGhpcy5tb2xlSW5zdGFuY2VkLnZpc2libGUgPSBtb2xlQ291bnQgPiAwO1xuICAgICAgaWYgKG1vbGVDb3VudCA+IDApIHRoaXMubW9sZUluc3RhbmNlZC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVTcGFya2xlcyhkdCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBHTFRGTG9hZGVyIH0gZnJvbSAndGhyZWUvYWRkb25zL2xvYWRlcnMvR0xURkxvYWRlci5qcyc7XG5pbXBvcnQgeyBDTElGRl9DT05TVEFOVFMsIERpZmZpY3VsdHlDb25maWcgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBSb2NrSGF6YXJkIHtcbiAgaWQ6IG51bWJlcjtcbiAgYWN0aXZlOiBib29sZWFuO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIHN0YXRlOiAnd2FybmluZycgfCAnZmFsbGluZyc7XG4gIHdhcm5pbmdUb3RhbDogbnVtYmVyO1xuICB3YXJuaW5nTGVmdDogbnVtYmVyO1xuICByb3RTcGVlZFg6IG51bWJlcjtcbiAgcm90U3BlZWRZOiBudW1iZXI7XG4gIHJvdFNwZWVkWjogbnVtYmVyO1xuICB3YXJuR3JvdXA6IFRIUkVFLkdyb3VwO1xuICB3YXJuQmVhbU1hdDogVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gIHdhcm5Db3JlTWF0OiBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcbiAgd2FybkJhZGdlOiBUSFJFRS5NZXNoO1xuICBib3VsZGVyTWVzaDogVEhSRUUuT2JqZWN0M0Q7XG4gIHNoYWRvd01lc2g6IFRIUkVFLk1lc2g7XG4gIGhpdFBsYXllcjogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIEluc3RhbmNlZFBhcnRpY2xlIHtcbiAgYWN0aXZlOiBib29sZWFuO1xuICBweDogbnVtYmVyO1xuICBweTogbnVtYmVyO1xuICBwejogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICB2ejogbnVtYmVyO1xuICByeDogbnVtYmVyO1xuICByeTogbnVtYmVyO1xuICByejogbnVtYmVyO1xuICBydng6IG51bWJlcjtcbiAgcnZ5OiBudW1iZXI7XG4gIHJ2ejogbnVtYmVyO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGdyYXZpdHk6IG51bWJlcjtcbn1cblxuY29uc3QgTUFYX1BPT0xFRF9IQVpBUkRTID0gMTI7XG5jb25zdCBNQVhfREVCUklTID0gNDg7XG5jb25zdCBNQVhfQ09ORkVUVEkgPSAxNjA7XG5jb25zdCBDT05GRVRUSV9DT0xPUlMgPSBbMHhmZjJhODUsIDB4MDBkNGZmLCAweGZmZDQyNiwgMHhhNmY3MmUsIDB4ZmZmZmZmLCAweGZmOGZhYl07XG5cbmZ1bmN0aW9uIGNyZWF0ZVdhcm5pbmdCYWRnZVRleHR1cmUoKTogVEhSRUUuQ2FudmFzVGV4dHVyZSB7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICBjYW52YXMud2lkdGggPSAxMjg7XG4gIGNhbnZhcy5oZWlnaHQgPSAxMjg7XG4gIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpITtcbiAgY3R4LmNsZWFyUmVjdCgwLCAwLCAxMjgsIDEyOCk7XG5cbiAgLy8gUmVkIHdhcm5pbmcgdHJpYW5nbGUgd2l0aCB3aGl0ZSBib3JkZXJcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKDY0LCAxMik7XG4gIGN0eC5saW5lVG8oMTE2LCAxMDgpO1xuICBjdHgubGluZVRvKDEyLCAxMDgpO1xuICBjdHguY2xvc2VQYXRoKCk7XG4gIGN0eC5maWxsU3R5bGUgPSAnI2ZmMjI0NCc7XG4gIGN0eC5maWxsKCk7XG4gIGN0eC5saW5lV2lkdGggPSAxMDtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICBjdHguc3Ryb2tlKCk7XG5cbiAgLy8gRXhjbGFtYXRpb24gbWFya1xuICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICBjdHguZmlsbFJlY3QoNTcsIDQyLCAxNCwgMzQpO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5hcmMoNjQsIDkxLCA4LCAwLCBNYXRoLlBJICogMik7XG4gIGN0eC5maWxsKCk7XG5cbiAgY29uc3QgdGV4ID0gbmV3IFRIUkVFLkNhbnZhc1RleHR1cmUoY2FudmFzKTtcbiAgdGV4LmNvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgcmV0dXJuIHRleDtcbn1cblxuZXhwb3J0IGNsYXNzIEhhemFyZE1hbmFnZXIge1xuICBwdWJsaWMgcmVhZG9ubHkgaGF6YXJkczogUm9ja0hhemFyZFtdID0gW107XG4gIHByaXZhdGUgcmVhZG9ubHkgcG9vbDogUm9ja0hhemFyZFtdID0gW107XG4gIHByaXZhdGUgcmVhZG9ubHkgc2NlbmU6IFRIUkVFLlNjZW5lO1xuICBwcml2YXRlIHJlYWRvbmx5IGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG5cbiAgcHJpdmF0ZSB3YXJuQmFkZ2VUZXg6IFRIUkVFLkNhbnZhc1RleHR1cmU7XG4gIHByaXZhdGUgYmVhbUdlbzogVEhSRUUuUGxhbmVHZW9tZXRyeTtcbiAgcHJpdmF0ZSBjb3JlR2VvOiBUSFJFRS5QbGFuZUdlb21ldHJ5O1xuICBwcml2YXRlIGJhZGdlR2VvOiBUSFJFRS5QbGFuZUdlb21ldHJ5O1xuICBwcml2YXRlIHNoYWRvd0dlbzogVEhSRUUuQ2lyY2xlR2VvbWV0cnk7XG4gIHByaXZhdGUgc2hhcmVkQmFkZ2VNYXQ6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICBwcml2YXRlIHNoYXJlZFNoYWRvd01hdDogVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG5cbiAgLy8gSW5zdGFuY2VkIHBhcnRpY2xlIHBvb2xzICgxIGRyYXcgY2FsbCBlYWNoLCB6ZXJvIHBlci1mcmFtZSBhbGxvY2F0aW9ucylcbiAgcHJpdmF0ZSBkZWJyaXNJbnN0YW5jZWQ6IFRIUkVFLkluc3RhbmNlZE1lc2g7XG4gIHByaXZhdGUgZGVicmlzUG9vbDogSW5zdGFuY2VkUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGNvbmZldHRpSW5zdGFuY2VkOiBUSFJFRS5JbnN0YW5jZWRNZXNoO1xuICBwcml2YXRlIGNvbmZldHRpUG9vbDogSW5zdGFuY2VkUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHJlYWRvbmx5IGR1bW15ID0gbmV3IFRIUkVFLk9iamVjdDNEKCk7XG5cbiAgcHJpdmF0ZSBzcGF3blRpbWVyID0gMC44O1xuICBwcml2YXRlIG5leHRJZCA9IDE7XG5cbiAgY29uc3RydWN0b3Ioc2NlbmU6IFRIUkVFLlNjZW5lLCBncmFkaWVudE1hcDogVEhSRUUuRGF0YVRleHR1cmUpIHtcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5ncm91cCk7XG4gICAgdGhpcy53YXJuQmFkZ2VUZXggPSBjcmVhdGVXYXJuaW5nQmFkZ2VUZXh0dXJlKCk7XG4gICAgdGhpcy5iZWFtR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMC45NSwgMjQpO1xuICAgIHRoaXMuY29yZUdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDAuMTYsIDI0KTtcbiAgICB0aGlzLmJhZGdlR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMS4wNSwgMS4wNSk7XG4gICAgdGhpcy5zaGFkb3dHZW8gPSBuZXcgVEhSRUUuQ2lyY2xlR2VvbWV0cnkoMC43NSwgMTIpO1xuXG4gICAgdGhpcy5zaGFyZWRCYWRnZU1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBtYXA6IHRoaXMud2FybkJhZGdlVGV4LFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLnNoYXJlZFNoYWRvd01hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHgwZjE3MmEsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMzgsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcblxuICAgIC8vIERlYnJpcyBJbnN0YW5jZWRNZXNoXG4gICAgY29uc3QgZGVicmlzR2VvID0gbmV3IFRIUkVFLkRvZGVjYWhlZHJvbkdlb21ldHJ5KDAuMTgsIDApO1xuICAgIGNvbnN0IGRlYnJpc01hdCA9IG5ldyBUSFJFRS5NZXNoVG9vbk1hdGVyaWFsKHsgY29sb3I6IDB4NjQ3NDhiLCBncmFkaWVudE1hcCB9KTtcbiAgICB0aGlzLmRlYnJpc0luc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKGRlYnJpc0dlbywgZGVicmlzTWF0LCBNQVhfREVCUklTKTtcbiAgICB0aGlzLmRlYnJpc0luc3RhbmNlZC5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5kZWJyaXNJbnN0YW5jZWQuY291bnQgPSAwO1xuICAgIHRoaXMuZGVicmlzSW5zdGFuY2VkLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLmRlYnJpc0luc3RhbmNlZCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IE1BWF9ERUJSSVM7IGkrKykge1xuICAgICAgdGhpcy5kZWJyaXNQb29sLnB1c2goe1xuICAgICAgICBhY3RpdmU6IGZhbHNlLFxuICAgICAgICBweDogMCwgcHk6IDAsIHB6OiAwLFxuICAgICAgICB2eDogMCwgdnk6IDAsIHZ6OiAwLFxuICAgICAgICByeDogMCwgcnk6IDAsIHJ6OiAwLFxuICAgICAgICBydng6IDAsIHJ2eTogMCwgcnZ6OiAwLFxuICAgICAgICBiYXNlU2NhbGU6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDEsXG4gICAgICAgIGdyYXZpdHk6IDE2LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ29uZmV0dGkgLyBTcGFya2xlIEluc3RhbmNlZE1lc2hcbiAgICBjb25zdCBjb25mZXR0aUdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDAuMjYsIDAuMjYpO1xuICAgIGNvbnN0IGNvbmZldHRpTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4ZmZmZmZmLCBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlIH0pO1xuICAgIHRoaXMuY29uZmV0dGlJbnN0YW5jZWQgPSBuZXcgVEhSRUUuSW5zdGFuY2VkTWVzaChjb25mZXR0aUdlbywgY29uZmV0dGlNYXQsIE1BWF9DT05GRVRUSSk7XG4gICAgdGhpcy5jb25mZXR0aUluc3RhbmNlZC5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5jb25mZXR0aUluc3RhbmNlZC5jb3VudCA9IDA7XG4gICAgdGhpcy5jb25mZXR0aUluc3RhbmNlZC52aXNpYmxlID0gZmFsc2U7XG4gICAgY29uc3QgdG1wQ29sID0gbmV3IFRIUkVFLkNvbG9yKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNQVhfQ09ORkVUVEk7IGkrKykge1xuICAgICAgdG1wQ29sLnNldEhleChDT05GRVRUSV9DT0xPUlNbaSAlIENPTkZFVFRJX0NPTE9SUy5sZW5ndGhdKTtcbiAgICAgIHRoaXMuY29uZmV0dGlJbnN0YW5jZWQuc2V0Q29sb3JBdChpLCB0bXBDb2wpO1xuICAgICAgdGhpcy5jb25mZXR0aVBvb2wucHVzaCh7XG4gICAgICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgICAgIHB4OiAwLCBweTogMCwgcHo6IDAsXG4gICAgICAgIHZ4OiAwLCB2eTogMCwgdno6IDAsXG4gICAgICAgIHJ4OiAwLCByeTogMCwgcno6IDAsXG4gICAgICAgIHJ2eDogMCwgcnZ5OiAwLCBydno6IDAsXG4gICAgICAgIGJhc2VTY2FsZTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMSxcbiAgICAgICAgZ3Jhdml0eTogMy40LFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmICh0aGlzLmNvbmZldHRpSW5zdGFuY2VkLmluc3RhbmNlQ29sb3IpIHtcbiAgICAgIHRoaXMuY29uZmV0dGlJbnN0YW5jZWQuaW5zdGFuY2VDb2xvci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgfVxuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuY29uZmV0dGlJbnN0YW5jZWQpO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGxvYWQoXG4gICAgbG9hZGVyOiBHTFRGTG9hZGVyLFxuICAgIHRleExvYWRlcjogVEhSRUUuVGV4dHVyZUxvYWRlcixcbiAgICBncmFkaWVudE1hcDogVEhSRUUuRGF0YVRleHR1cmUsXG4gICk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IFtib3VsZGVyR2x0ZiwgYm91bGRlclRleF0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICBsb2FkZXIubG9hZEFzeW5jKCdhc3NldHMvbW9kZWxzL2JvdWxkZXIuZ2xiJyksXG4gICAgICB0ZXhMb2FkZXIubG9hZEFzeW5jKCdhc3NldHMvdGV4dHVyZXMvYm91bGRlcl9yb2NrLnBuZycpLFxuICAgIF0pO1xuICAgIGJvdWxkZXJUZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIGJvdWxkZXJUZXgud3JhcFMgPSBUSFJFRS5SZXBlYXRXcmFwcGluZztcbiAgICBib3VsZGVyVGV4LndyYXBUID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgYm91bGRlclRleC5taW5GaWx0ZXIgPSBUSFJFRS5MaW5lYXJNaXBtYXBOZWFyZXN0RmlsdGVyO1xuXG4gICAgY29uc3Qgcm9ja01hdCA9IG5ldyBUSFJFRS5NZXNoVG9vbk1hdGVyaWFsKHtcbiAgICAgIG1hcDogYm91bGRlclRleCxcbiAgICAgIGNvbG9yOiBuZXcgVEhSRUUuQ29sb3IoMHhjYmQ1ZTEpLFxuICAgICAgZ3JhZGllbnRNYXAsXG4gICAgfSk7XG5cbiAgICAvLyBCb3VsZGVycyBhbHJlYWR5IHByb2plY3QgYSBsaWdodHdlaWdodCBkcm9wLXNoYWRvdyBkaXNjIG9uIHRoZSBjbGlmZiB3YWxsLCBzbyBza2lwIGNhc3RTaGFkb3dcbiAgICBib3VsZGVyR2x0Zi5zY2VuZS50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICBpZiAoKG9iaiBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgY29uc3QgbSA9IG9iaiBhcyBUSFJFRS5NZXNoO1xuICAgICAgICBtLm1hdGVyaWFsID0gcm9ja01hdDtcbiAgICAgICAgbS5jYXN0U2hhZG93ID0gZmFsc2U7XG4gICAgICAgIG0ucmVjZWl2ZVNoYWRvdyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gUHJlLWJ1aWxkIHJldXNhYmxlIGhhemFyZCBwb29sIHNvIHplcm8gbWVzaGVzL21hdGVyaWFscyBhcmUgYWxsb2NhdGVkIGR1cmluZyBnYW1lcGxheVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgTUFYX1BPT0xFRF9IQVpBUkRTOyBpKyspIHtcbiAgICAgIGNvbnN0IHdhcm5Hcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgICAgY29uc3Qgd2FybkJlYW1NYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmZjAwMmIsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjQyLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgYmVhbSA9IG5ldyBUSFJFRS5NZXNoKHRoaXMuYmVhbUdlbywgd2FybkJlYW1NYXQpO1xuICAgICAgYmVhbS5wb3NpdGlvbi5zZXQoMCwgMCwgMC4wOCk7XG4gICAgICB3YXJuR3JvdXAuYWRkKGJlYW0pO1xuXG4gICAgICBjb25zdCB3YXJuQ29yZU1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAweGZmNGQ2ZCxcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDAuOTUsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBjb3JlID0gbmV3IFRIUkVFLk1lc2godGhpcy5jb3JlR2VvLCB3YXJuQ29yZU1hdCk7XG4gICAgICBjb3JlLnBvc2l0aW9uLnNldCgwLCAwLCAwLjEwKTtcbiAgICAgIHdhcm5Hcm91cC5hZGQoY29yZSk7XG5cbiAgICAgIGNvbnN0IHdhcm5CYWRnZSA9IG5ldyBUSFJFRS5NZXNoKHRoaXMuYmFkZ2VHZW8sIHRoaXMuc2hhcmVkQmFkZ2VNYXQpO1xuICAgICAgd2FybkJhZGdlLnBvc2l0aW9uLnNldCgwLCAyLjEsIDAuMjUpO1xuICAgICAgd2Fybkdyb3VwLmFkZCh3YXJuQmFkZ2UpO1xuICAgICAgd2Fybkdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHRoaXMuZ3JvdXAuYWRkKHdhcm5Hcm91cCk7XG5cbiAgICAgIGNvbnN0IGJvdWxkZXJNZXNoID0gYm91bGRlckdsdGYuc2NlbmUuY2xvbmUodHJ1ZSk7XG4gICAgICBib3VsZGVyTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLmdyb3VwLmFkZChib3VsZGVyTWVzaCk7XG5cbiAgICAgIGNvbnN0IHNoYWRvd01lc2ggPSBuZXcgVEhSRUUuTWVzaCh0aGlzLnNoYWRvd0dlbywgdGhpcy5zaGFyZWRTaGFkb3dNYXQpO1xuICAgICAgc2hhZG93TWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLmdyb3VwLmFkZChzaGFkb3dNZXNoKTtcblxuICAgICAgdGhpcy5wb29sLnB1c2goe1xuICAgICAgICBpZDogMCxcbiAgICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgICAgeDogMCxcbiAgICAgICAgeTogMCxcbiAgICAgICAgcmFkaXVzOiAwLjc1LFxuICAgICAgICBzcGVlZDogMTUsXG4gICAgICAgIHN0YXRlOiAnd2FybmluZycsXG4gICAgICAgIHdhcm5pbmdUb3RhbDogMSxcbiAgICAgICAgd2FybmluZ0xlZnQ6IDEsXG4gICAgICAgIHJvdFNwZWVkWDogMCxcbiAgICAgICAgcm90U3BlZWRZOiAwLFxuICAgICAgICByb3RTcGVlZFo6IDAsXG4gICAgICAgIHdhcm5Hcm91cCxcbiAgICAgICAgd2FybkJlYW1NYXQsXG4gICAgICAgIHdhcm5Db3JlTWF0LFxuICAgICAgICB3YXJuQmFkZ2UsXG4gICAgICAgIGJvdWxkZXJNZXNoLFxuICAgICAgICBzaGFkb3dNZXNoLFxuICAgICAgICBoaXRQbGF5ZXI6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGNsZWFyKCk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5oYXphcmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0aGlzLnJlbGVhc2VIYXphcmQodGhpcy5oYXphcmRzW2ldKTtcbiAgICB9XG4gICAgdGhpcy5oYXphcmRzLmxlbmd0aCA9IDA7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZGVicmlzUG9vbC5sZW5ndGg7IGkrKykge1xuICAgICAgdGhpcy5kZWJyaXNQb29sW2ldLmFjdGl2ZSA9IGZhbHNlO1xuICAgIH1cbiAgICB0aGlzLmRlYnJpc0luc3RhbmNlZC5jb3VudCA9IDA7XG4gICAgdGhpcy5kZWJyaXNJbnN0YW5jZWQudmlzaWJsZSA9IGZhbHNlO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmNvbmZldHRpUG9vbC5sZW5ndGg7IGkrKykge1xuICAgICAgdGhpcy5jb25mZXR0aVBvb2xbaV0uYWN0aXZlID0gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMuY29uZmV0dGlJbnN0YW5jZWQuY291bnQgPSAwO1xuICAgIHRoaXMuY29uZmV0dGlJbnN0YW5jZWQudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDAuNjU7XG4gIH1cblxuICBwcml2YXRlIGFjcXVpcmVIYXphcmQoKTogUm9ja0hhemFyZCB8IG51bGwge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5wb29sLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoIXRoaXMucG9vbFtpXS5hY3RpdmUpIHtcbiAgICAgICAgdGhpcy5wb29sW2ldLmFjdGl2ZSA9IHRydWU7XG4gICAgICAgIHJldHVybiB0aGlzLnBvb2xbaV07XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSByZWxlYXNlSGF6YXJkKGg6IFJvY2tIYXphcmQpOiB2b2lkIHtcbiAgICBoLmFjdGl2ZSA9IGZhbHNlO1xuICAgIGgud2Fybkdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICBoLmJvdWxkZXJNZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICBoLnNoYWRvd01lc2gudmlzaWJsZSA9IGZhbHNlO1xuICB9XG5cbiAgcHVibGljIGdldE5lYXJlc3REYW5nZXJEaXJlY3Rpb24ocGxheWVyWDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBsZXQgY2xvc2VzdER4ID0gMDtcbiAgICBsZXQgYmVzdERpc3QgPSBJbmZpbml0eTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuaGF6YXJkcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgaCA9IHRoaXMuaGF6YXJkc1tpXTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmFicyhoLnggLSBwbGF5ZXJYKTtcbiAgICAgIGlmIChkaXN0IDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkaXN0O1xuICAgICAgICBjbG9zZXN0RHggPSBoLnggLSBwbGF5ZXJYO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYmVzdERpc3QgPiAyLjIpIHtcbiAgICAgIHJldHVybiBwbGF5ZXJYID49IDAgPyAtMSA6IDE7XG4gICAgfVxuICAgIGlmIChNYXRoLmFicyhjbG9zZXN0RHgpIDwgMC4xNSkge1xuICAgICAgcmV0dXJuIHBsYXllclggPj0gMCA/IC0xIDogMTtcbiAgICB9XG4gICAgcmV0dXJuIGNsb3Nlc3REeCA+IDAgPyAtMSA6IDE7XG4gIH1cblxuICBwcml2YXRlIHBpY2tTcGF3blgocGxheWVyWDogbnVtYmVyLCBkaWZmOiBEaWZmaWN1bHR5Q29uZmlnKTogbnVtYmVyIHtcbiAgICBjb25zdCBoYWxmVyA9IENMSUZGX0NPTlNUQU5UUy5IQUxGX1BMQVlfV0lEVEggLSAwLjE1O1xuICAgIGZvciAobGV0IGF0dGVtcHQgPSAwOyBhdHRlbXB0IDwgODsgYXR0ZW1wdCsrKSB7XG4gICAgICBsZXQgeDogbnVtYmVyO1xuICAgICAgaWYgKGF0dGVtcHQgPT09IDAgJiYgTWF0aC5yYW5kb20oKSA8IGRpZmYuYWltZWRCaWFzKSB7XG4gICAgICAgIHggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAocGxheWVyWCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEuNCwgLWhhbGZXLCBoYWxmVyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB4ID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBoYWxmVztcbiAgICAgIH1cbiAgICAgIGxldCB0b29DbG9zZSA9IGZhbHNlO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmhhemFyZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgaCA9IHRoaXMuaGF6YXJkc1tpXTtcbiAgICAgICAgaWYgKGguc3RhdGUgPT09ICd3YXJuaW5nJyAmJiBNYXRoLmFicyhoLnggLSB4KSA8IDEuNTUpIHtcbiAgICAgICAgICB0b29DbG9zZSA9IHRydWU7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICghdG9vQ2xvc2UpIHJldHVybiB4O1xuICAgIH1cbiAgICByZXR1cm4gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBoYWxmVztcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25IYXphcmQocGxheWVyWDogbnVtYmVyLCBwbGF5ZXJZOiBudW1iZXIsIGRpZmY6IERpZmZpY3VsdHlDb25maWcsIG9uV2FybjogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIGNvbnN0IGggPSB0aGlzLmFjcXVpcmVIYXphcmQoKTtcbiAgICBpZiAoIWgpIHJldHVybjtcblxuICAgIGNvbnN0IHggPSB0aGlzLnBpY2tTcGF3blgocGxheWVyWCwgZGlmZik7XG4gICAgY29uc3QgcmFkaXVzID0gZGlmZi5yb2NrUmFkaXVzICogKDAuOSArIE1hdGgucmFuZG9tKCkgKiAwLjIyKTtcbiAgICBjb25zdCBzdGFydFkgPSBNYXRoLm1pbihDTElGRl9DT05TVEFOVFMuU1VNTUlUX0hFSUdIVCArIDkuNSwgcGxheWVyWSArIDEzLjUpO1xuXG4gICAgaC5pZCA9IHRoaXMubmV4dElkKys7XG4gICAgaC54ID0geDtcbiAgICBoLnkgPSBzdGFydFk7XG4gICAgaC5yYWRpdXMgPSByYWRpdXM7XG4gICAgaC5zcGVlZCA9IGRpZmYucm9ja1NwZWVkICogKDAuOTQgKyBNYXRoLnJhbmRvbSgpICogMC4xNCk7XG4gICAgaC5zdGF0ZSA9ICd3YXJuaW5nJztcbiAgICBoLndhcm5pbmdUb3RhbCA9IGRpZmYud2FybmluZ1RpbWU7XG4gICAgaC53YXJuaW5nTGVmdCA9IGRpZmYud2FybmluZ1RpbWU7XG4gICAgaC5yb3RTcGVlZFggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA3O1xuICAgIGgucm90U3BlZWRZID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNjtcbiAgICBoLnJvdFNwZWVkWiA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDg7XG4gICAgaC5oaXRQbGF5ZXIgPSBmYWxzZTtcblxuICAgIGgud2Fybkdyb3VwLnBvc2l0aW9uLnNldCh4LCBwbGF5ZXJZICsgMi41LCBDTElGRl9DT05TVEFOVFMuQ0xJRkZfWik7XG4gICAgaC53YXJuR3JvdXAudmlzaWJsZSA9IHRydWU7XG4gICAgaC53YXJuQmFkZ2UudmlzaWJsZSA9IHRydWU7XG4gICAgaC53YXJuQmVhbU1hdC5vcGFjaXR5ID0gMC40MjtcbiAgICBoLndhcm5Db3JlTWF0Lm9wYWNpdHkgPSAwLjk1O1xuXG4gICAgaC5ib3VsZGVyTWVzaC5zY2FsZS5zZXRTY2FsYXIocmFkaXVzIC8gMC44NSk7XG4gICAgaC5ib3VsZGVyTWVzaC5wb3NpdGlvbi5zZXQoeCwgc3RhcnRZLCBDTElGRl9DT05TVEFOVFMuUExBWUVSX1ogKyAwLjEyKTtcbiAgICBoLmJvdWxkZXJNZXNoLnJvdGF0aW9uLnNldCgwLCAwLCAwKTtcbiAgICBoLmJvdWxkZXJNZXNoLnZpc2libGUgPSBmYWxzZTtcblxuICAgIGguc2hhZG93TWVzaC5zY2FsZS5zZXRTY2FsYXIocmFkaXVzIC8gMC43Mik7XG4gICAgaC5zaGFkb3dNZXNoLnBvc2l0aW9uLnNldCh4LCBzdGFydFksIENMSUZGX0NPTlNUQU5UUy5DTElGRl9aICsgMC4wNyk7XG4gICAgaC5zaGFkb3dNZXNoLnZpc2libGUgPSBmYWxzZTtcblxuICAgIHRoaXMuaGF6YXJkcy5wdXNoKGgpO1xuICAgIG9uV2FybigpO1xuICB9XG5cbiAgcHVibGljIHNwYXduUm9ja1NoYXR0ZXIoeDogbnVtYmVyLCB5OiBudW1iZXIsIHo6IG51bWJlcik6IHZvaWQge1xuICAgIGxldCBzcGF3bmVkID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZGVicmlzUG9vbC5sZW5ndGggJiYgc3Bhd25lZCA8IDEyOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmRlYnJpc1Bvb2xbaV07XG4gICAgICBpZiAocC5hY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgcC5hY3RpdmUgPSB0cnVlO1xuICAgICAgcC5weCA9IHg7XG4gICAgICBwLnB5ID0geTtcbiAgICAgIHAucHogPSB6O1xuICAgICAgcC52eCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDcuNTtcbiAgICAgIHAudnkgPSAyLjAgKyBNYXRoLnJhbmRvbSgpICogNC41O1xuICAgICAgcC52eiA9IDEuMiArIE1hdGgucmFuZG9tKCkgKiA0LjU7XG4gICAgICBwLnJ4ID0gTWF0aC5yYW5kb20oKSAqIDY7XG4gICAgICBwLnJ5ID0gTWF0aC5yYW5kb20oKSAqIDY7XG4gICAgICBwLnJ6ID0gTWF0aC5yYW5kb20oKSAqIDY7XG4gICAgICBwLnJ2eCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0O1xuICAgICAgcC5ydnkgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNDtcbiAgICAgIHAucnZ6ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQ7XG4gICAgICBwLmJhc2VTY2FsZSA9IDAuNiArIE1hdGgucmFuZG9tKCkgKiAwLjk7XG4gICAgICBwLmxpZmUgPSAwO1xuICAgICAgcC5tYXhMaWZlID0gMC43ICsgTWF0aC5yYW5kb20oKSAqIDAuNDtcbiAgICAgIHAuZ3Jhdml0eSA9IDE2LjA7XG4gICAgICBzcGF3bmVkKys7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNwYXduU3VtbWl0Q29uZmV0dGkoeDogbnVtYmVyLCB5OiBudW1iZXIsIHo6IG51bWJlciwgY291bnQgPSA2NCk6IHZvaWQge1xuICAgIGxldCBzcGF3bmVkID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuY29uZmV0dGlQb29sLmxlbmd0aCAmJiBzcGF3bmVkIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuY29uZmV0dGlQb29sW2ldO1xuICAgICAgaWYgKHAuYWN0aXZlKSBjb250aW51ZTtcbiAgICAgIHAuYWN0aXZlID0gdHJ1ZTtcbiAgICAgIHAucHggPSB4ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMy44O1xuICAgICAgcC5weSA9IHkgKyAwLjggKyBNYXRoLnJhbmRvbSgpICogMi4yO1xuICAgICAgcC5weiA9IHogKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyLjQ7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwcmVhZCA9IDEuNCArIE1hdGgucmFuZG9tKCkgKiAzLjY7XG4gICAgICBwLnZ4ID0gTWF0aC5jb3MoYW5nbGUpICogc3ByZWFkO1xuICAgICAgcC52eSA9IDMuOCArIE1hdGgucmFuZG9tKCkgKiA1LjI7XG4gICAgICBwLnZ6ID0gTWF0aC5zaW4oYW5nbGUpICogc3ByZWFkO1xuICAgICAgcC5yeCA9IE1hdGgucmFuZG9tKCkgKiA2O1xuICAgICAgcC5yeSA9IE1hdGgucmFuZG9tKCkgKiA2O1xuICAgICAgcC5yeiA9IE1hdGgucmFuZG9tKCkgKiA2O1xuICAgICAgcC5ydnggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMTtcbiAgICAgIHAucnZ5ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTE7XG4gICAgICBwLnJ2eiA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDExO1xuICAgICAgcC5iYXNlU2NhbGUgPSAwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuNzU7XG4gICAgICBwLmxpZmUgPSAwO1xuICAgICAgcC5tYXhMaWZlID0gMi4wICsgTWF0aC5yYW5kb20oKSAqIDEuNDtcbiAgICAgIHAuZ3Jhdml0eSA9IDMuMjtcbiAgICAgIHNwYXduZWQrKztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBhcnRpY2xlUG9vbChcbiAgICBwb29sOiBJbnN0YW5jZWRQYXJ0aWNsZVtdLFxuICAgIGluc3RhbmNlZDogVEhSRUUuSW5zdGFuY2VkTWVzaCxcbiAgICBkdDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBsZXQgYWN0aXZlQ291bnQgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9vbC5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHBvb2xbaV07XG4gICAgICBpZiAoIXAuYWN0aXZlKSBjb250aW51ZTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC52eSAtPSBwLmdyYXZpdHkgKiBkdDtcbiAgICAgIHAucHggKz0gcC52eCAqIGR0O1xuICAgICAgcC5weSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnB6ICs9IHAudnogKiBkdDtcbiAgICAgIHAucnggKz0gcC5ydnggKiBkdDtcbiAgICAgIHAucnkgKz0gcC5ydnkgKiBkdDtcbiAgICAgIHAucnogKz0gcC5ydnogKiBkdDtcbiAgICAgIGNvbnN0IHMgPSBwLmJhc2VTY2FsZSAqIE1hdGgubWF4KDAuMDEsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgdGhpcy5kdW1teS5wb3NpdGlvbi5zZXQocC5weCwgcC5weSwgcC5weik7XG4gICAgICB0aGlzLmR1bW15LnJvdGF0aW9uLnNldChwLnJ4LCBwLnJ5LCBwLnJ6KTtcbiAgICAgIHRoaXMuZHVtbXkuc2NhbGUuc2V0U2NhbGFyKHMpO1xuICAgICAgdGhpcy5kdW1teS51cGRhdGVNYXRyaXgoKTtcbiAgICAgIGluc3RhbmNlZC5zZXRNYXRyaXhBdChhY3RpdmVDb3VudCsrLCB0aGlzLmR1bW15Lm1hdHJpeCk7XG4gICAgfVxuICAgIGluc3RhbmNlZC5jb3VudCA9IGFjdGl2ZUNvdW50O1xuICAgIGluc3RhbmNlZC52aXNpYmxlID0gYWN0aXZlQ291bnQgPiAwO1xuICAgIGlmIChhY3RpdmVDb3VudCA+IDApIHtcbiAgICAgIGluc3RhbmNlZC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShcbiAgICBkdDogbnVtYmVyLFxuICAgIGVsYXBzZWQ6IG51bWJlcixcbiAgICBzcGF3bmluZ0VuYWJsZWQ6IGJvb2xlYW4sXG4gICAgcGxheWVyWDogbnVtYmVyLFxuICAgIHBsYXllclk6IG51bWJlcixcbiAgICBkaWZmOiBEaWZmaWN1bHR5Q29uZmlnLFxuICAgIG9uV2FybjogKCkgPT4gdm9pZCxcbiAgICBvblBsYXllckhpdDogKGhhemFyZDogUm9ja0hhemFyZCkgPT4gdm9pZCxcbiAgKTogdm9pZCB7XG4gICAgLy8gLS0tLSBTcGF3biBzY2hlZHVsZXIgLS0tLVxuICAgIGlmIChzcGF3bmluZ0VuYWJsZWQgJiYgcGxheWVyWSA8IENMSUZGX0NPTlNUQU5UUy5TVU1NSVRfSEVJR0hUIC0gMS41KSB7XG4gICAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zcGF3blRpbWVyIDw9IDAgJiYgdGhpcy5oYXphcmRzLmxlbmd0aCA8IGRpZmYubWF4QWN0aXZlUm9ja3MpIHtcbiAgICAgICAgdGhpcy5zcGF3bkhhemFyZChwbGF5ZXJYLCBwbGF5ZXJZLCBkaWZmLCBvbldhcm4pO1xuICAgICAgICBjb25zdCBwcm9ncmVzcyA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChwbGF5ZXJZIC8gQ0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFQsIDAsIDEpO1xuICAgICAgICBjb25zdCBpbnRlcnZhbCA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKGRpZmYuc3Bhd25JbnRlcnZhbCwgZGlmZi5taW5TcGF3bkludGVydmFsLCBwcm9ncmVzcyk7XG4gICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IGludGVydmFsICogKDAuODUgKyBNYXRoLnJhbmRvbSgpICogMC4zKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAtLS0tIFVwZGF0ZSBoYXphcmRzIC0tLS1cbiAgICBmb3IgKGxldCBpID0gdGhpcy5oYXphcmRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBoID0gdGhpcy5oYXphcmRzW2ldO1xuICAgICAgaWYgKGguc3RhdGUgPT09ICd3YXJuaW5nJykge1xuICAgICAgICBoLndhcm5pbmdMZWZ0IC09IGR0O1xuICAgICAgICBoLndhcm5Hcm91cC5wb3NpdGlvbi55ID0gcGxheWVyWSArIDIuNTtcbiAgICAgICAgY29uc3QgdXJnZW5jeSA9IDEgLSBNYXRoLm1heCgwLCBoLndhcm5pbmdMZWZ0IC8gaC53YXJuaW5nVG90YWwpO1xuICAgICAgICBjb25zdCBwdWxzZVNwZWVkID0gMTAgKyB1cmdlbmN5ICogMjQ7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4oZWxhcHNlZCAqIHB1bHNlU3BlZWQpO1xuICAgICAgICBoLndhcm5CZWFtTWF0Lm9wYWNpdHkgPSAwLjIyICsgcHVsc2UgKiAoMC4yOCArIHVyZ2VuY3kgKiAwLjIyKTtcbiAgICAgICAgaC53YXJuQ29yZU1hdC5vcGFjaXR5ID0gMC41NSArIHB1bHNlICogMC40NTtcbiAgICAgICAgY29uc3QgYmFkZ2VTY2FsZSA9IDAuODUgKyBwdWxzZSAqIDAuMjggKyB1cmdlbmN5ICogMC4yO1xuICAgICAgICBoLndhcm5CYWRnZS5zY2FsZS5zZXRTY2FsYXIoYmFkZ2VTY2FsZSk7XG5cbiAgICAgICAgaWYgKGgud2FybmluZ0xlZnQgPD0gMCkge1xuICAgICAgICAgIGguc3RhdGUgPSAnZmFsbGluZyc7XG4gICAgICAgICAgaC55ID0gTWF0aC5taW4oQ0xJRkZfQ09OU1RBTlRTLlNVTU1JVF9IRUlHSFQgKyA5LjAsIHBsYXllclkgKyAxMy41KTtcbiAgICAgICAgICBoLmJvdWxkZXJNZXNoLnBvc2l0aW9uLnNldChoLngsIGgueSwgQ0xJRkZfQ09OU1RBTlRTLlBMQVlFUl9aICsgMC4xMik7XG4gICAgICAgICAgaC5ib3VsZGVyTWVzaC52aXNpYmxlID0gdHJ1ZTtcbiAgICAgICAgICBoLnNoYWRvd01lc2gucG9zaXRpb24uc2V0KGgueCwgaC55LCBDTElGRl9DT05TVEFOVFMuQ0xJRkZfWiArIDAuMDcpO1xuICAgICAgICAgIGguc2hhZG93TWVzaC52aXNpYmxlID0gdHJ1ZTtcbiAgICAgICAgICBoLndhcm5CYWRnZS52aXNpYmxlID0gZmFsc2U7XG4gICAgICAgICAgaC53YXJuQmVhbU1hdC5vcGFjaXR5ID0gMC4xNjtcbiAgICAgICAgICBoLndhcm5Db3JlTWF0Lm9wYWNpdHkgPSAwLjM7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGgueSAtPSBoLnNwZWVkICogZHQ7XG4gICAgICAgIGguYm91bGRlck1lc2gucG9zaXRpb24ueSA9IGgueTtcbiAgICAgICAgaC5ib3VsZGVyTWVzaC5yb3RhdGlvbi54ICs9IGgucm90U3BlZWRYICogZHQ7XG4gICAgICAgIGguYm91bGRlck1lc2gucm90YXRpb24ueSArPSBoLnJvdFNwZWVkWSAqIGR0O1xuICAgICAgICBoLmJvdWxkZXJNZXNoLnJvdGF0aW9uLnogKz0gaC5yb3RTcGVlZFogKiBkdDtcbiAgICAgICAgaC5zaGFkb3dNZXNoLnBvc2l0aW9uLnkgPSBoLnk7XG4gICAgICAgIGlmIChoLndhcm5Hcm91cC52aXNpYmxlKSB7XG4gICAgICAgICAgaC53YXJuQmVhbU1hdC5vcGFjaXR5ID0gTWF0aC5tYXgoMCwgaC53YXJuQmVhbU1hdC5vcGFjaXR5IC0gZHQgKiAwLjM1KTtcbiAgICAgICAgICBoLndhcm5Db3JlTWF0Lm9wYWNpdHkgPSBNYXRoLm1heCgwLCBoLndhcm5Db3JlTWF0Lm9wYWNpdHkgLSBkdCAqIDAuNik7XG4gICAgICAgICAgaWYgKGgud2FybkJlYW1NYXQub3BhY2l0eSA8PSAwLjAwNSAmJiBoLndhcm5Db3JlTWF0Lm9wYWNpdHkgPD0gMC4wMDUpIHtcbiAgICAgICAgICAgIGgud2Fybkdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDb2xsaXNpb24gY2hlY2sgYWdhaW5zdCBjbGltYmVyIHRvcnNvIGNlbnRlciAocGxheWVyWSArIDAuODUpXG4gICAgICAgIGlmICghaC5oaXRQbGF5ZXIgJiYgc3Bhd25pbmdFbmFibGVkKSB7XG4gICAgICAgICAgY29uc3QgZHggPSBoLnggLSBwbGF5ZXJYO1xuICAgICAgICAgIGNvbnN0IGR5ID0gaC55IC0gKHBsYXllclkgKyAwLjg1KTtcbiAgICAgICAgICBjb25zdCBoaXREaXN0ID0gaC5yYWRpdXMgKiAwLjc2ICsgMC4zODtcbiAgICAgICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPCBoaXREaXN0ICogaGl0RGlzdCkge1xuICAgICAgICAgICAgaC5oaXRQbGF5ZXIgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5zcGF3blJvY2tTaGF0dGVyKGgueCwgaC55LCBDTElGRl9DT05TVEFOVFMuUExBWUVSX1ogKyAwLjIpO1xuICAgICAgICAgICAgb25QbGF5ZXJIaXQoaCk7XG4gICAgICAgICAgICB0aGlzLnJlbGVhc2VIYXphcmQoaCk7XG4gICAgICAgICAgICB0aGlzLmhhemFyZHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGgueSA8IE1hdGgubWluKC00LCBwbGF5ZXJZIC0gMTIpKSB7XG4gICAgICAgICAgdGhpcy5yZWxlYXNlSGF6YXJkKGgpO1xuICAgICAgICAgIHRoaXMuaGF6YXJkcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAtLS0tIFVwZGF0ZSBpbnN0YW5jZWQgcGFydGljbGVzIC0tLS1cbiAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlUG9vbCh0aGlzLmRlYnJpc1Bvb2wsIHRoaXMuZGVicmlzSW5zdGFuY2VkLCBkdCk7XG4gICAgdGhpcy51cGRhdGVQYXJ0aWNsZVBvb2wodGhpcy5jb25mZXR0aVBvb2wsIHRoaXMuY29uZmV0dGlJbnN0YW5jZWQsIGR0KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEJlc3RSZWNvcmRzLCBDYW1lcmFNb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNUT1JBR0VfS0VZID0gJ3N1bW1pdF9zdGFyX2FzY2VudF9yZWNvcmRzX3YxJztcbmNvbnN0IENBTUVSQV9TVE9SQUdFX0tFWSA9ICdzdW1taXRfc3Rhcl9hc2NlbnRfY2FtZXJhX3YxJztcbmNvbnN0IG1lbVN0b3JlID0gbmV3IE1hcDxzdHJpbmcsIHN0cmluZz4oKTtcblxuZnVuY3Rpb24gc2FmZUxvY2FsR2V0KGtleTogc3RyaW5nKTogc3RyaW5nIHwgbnVsbCB7XG4gIHRyeSB7XG4gICAgcmV0dXJuIHdpbmRvdy5sb2NhbFN0b3JhZ2UuZ2V0SXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gbWVtU3RvcmUuZ2V0KGtleSkgPz8gbnVsbDtcbiAgfVxufVxuXG5mdW5jdGlvbiBzYWZlTG9jYWxTZXQoa2V5OiBzdHJpbmcsIHZhbHVlOiBzdHJpbmcpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICB3aW5kb3cubG9jYWxTdG9yYWdlLnNldEl0ZW0oa2V5LCB2YWx1ZSk7XG4gIH0gY2F0Y2gge1xuICAgIG1lbVN0b3JlLnNldChrZXksIHZhbHVlKTtcbiAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZEJlc3RSZWNvcmRzKCk6IFByb21pc2U8QmVzdFJlY29yZHM+IHtcbiAgY29uc3QgZGVmYXVsdHM6IEJlc3RSZWNvcmRzID0geyBlYXN5OiBudWxsLCBub3JtYWw6IG51bGwsIGhhcmQ6IG51bGwgfTtcbiAgdHJ5IHtcbiAgICBpZiAod2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2UpIHtcbiAgICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgd2luZG93LnBpbGxvd2ZvcnQuc3RvcmFnZS5nZXQ8UGFydGlhbDxCZXN0UmVjb3Jkcz4+KFNUT1JBR0VfS0VZLCBkZWZhdWx0cyksXG4gICAgICAgIG5ldyBQcm9taXNlPG51bGw+KChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KCgpID0+IHJlc29sdmUobnVsbCksIDYwMCkpLFxuICAgICAgXSk7XG4gICAgICBpZiAoc2F2ZWQgJiYgdHlwZW9mIHNhdmVkID09PSAnb2JqZWN0Jykge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGVhc3k6IHR5cGVvZiBzYXZlZC5lYXN5ID09PSAnbnVtYmVyJyA/IHNhdmVkLmVhc3kgOiBudWxsLFxuICAgICAgICAgIG5vcm1hbDogdHlwZW9mIHNhdmVkLm5vcm1hbCA9PT0gJ251bWJlcicgPyBzYXZlZC5ub3JtYWwgOiBudWxsLFxuICAgICAgICAgIGhhcmQ6IHR5cGVvZiBzYXZlZC5oYXJkID09PSAnbnVtYmVyJyA/IHNhdmVkLmhhcmQgOiBudWxsLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgcmV0dXJuIGRlZmF1bHRzO1xuICAgIH1cbiAgICBjb25zdCByYXcgPSBzYWZlTG9jYWxHZXQoU1RPUkFHRV9LRVkpO1xuICAgIGlmICghcmF3KSByZXR1cm4gZGVmYXVsdHM7XG4gICAgY29uc3QgcGFyc2VkID0gSlNPTi5wYXJzZShyYXcpIGFzIFBhcnRpYWw8QmVzdFJlY29yZHM+O1xuICAgIHJldHVybiB7XG4gICAgICBlYXN5OiB0eXBlb2YgcGFyc2VkLmVhc3kgPT09ICdudW1iZXInID8gcGFyc2VkLmVhc3kgOiBudWxsLFxuICAgICAgbm9ybWFsOiB0eXBlb2YgcGFyc2VkLm5vcm1hbCA9PT0gJ251bWJlcicgPyBwYXJzZWQubm9ybWFsIDogbnVsbCxcbiAgICAgIGhhcmQ6IHR5cGVvZiBwYXJzZWQuaGFyZCA9PT0gJ251bWJlcicgPyBwYXJzZWQuaGFyZCA6IG51bGwsXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRzO1xuICB9XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlQmVzdFJlY29yZHMocmVjb3JkczogQmVzdFJlY29yZHMpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBpZiAod2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2UpIHtcbiAgICAgIGF3YWl0IHdpbmRvdy5waWxsb3dmb3J0LnN0b3JhZ2Uuc2V0KFNUT1JBR0VfS0VZLCByZWNvcmRzKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc2FmZUxvY2FsU2V0KFNUT1JBR0VfS0VZLCBKU09OLnN0cmluZ2lmeShyZWNvcmRzKSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBzdG9yYWdlIGVycm9ycyBpbiByZXN0cmljdGVkIGVudmlyb25tZW50c1xuICB9XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkQ2FtZXJhTW9kZSgpOiBQcm9taXNlPENhbWVyYU1vZGU+IHtcbiAgdHJ5IHtcbiAgICBpZiAod2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2UpIHtcbiAgICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgd2luZG93LnBpbGxvd2ZvcnQuc3RvcmFnZS5nZXQ8c3RyaW5nPihDQU1FUkFfU1RPUkFHRV9LRVksICdkZWZhdWx0JyksXG4gICAgICAgIG5ldyBQcm9taXNlPG51bGw+KChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KCgpID0+IHJlc29sdmUobnVsbCksIDYwMCkpLFxuICAgICAgXSk7XG4gICAgICByZXR1cm4gc2F2ZWQgPT09ICd0b3BEb3duJyB8fCBzYXZlZCA9PT0gJ2xvd0xlZnQnID8gJ3RvcERvd24nIDogJ2RlZmF1bHQnO1xuICAgIH1cbiAgICBjb25zdCByYXcgPSBzYWZlTG9jYWxHZXQoQ0FNRVJBX1NUT1JBR0VfS0VZKTtcbiAgICByZXR1cm4gcmF3ID09PSAndG9wRG93bicgfHwgcmF3ID09PSAnbG93TGVmdCcgPyAndG9wRG93bicgOiAnZGVmYXVsdCc7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiAnZGVmYXVsdCc7XG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVDYW1lcmFNb2RlKG1vZGU6IENhbWVyYU1vZGUpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBpZiAod2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2UpIHtcbiAgICAgIGF3YWl0IHdpbmRvdy5waWxsb3dmb3J0LnN0b3JhZ2Uuc2V0KENBTUVSQV9TVE9SQUdFX0tFWSwgbW9kZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHNhZmVMb2NhbFNldChDQU1FUkFfU1RPUkFHRV9LRVksIG1vZGUpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgc3RvcmFnZSBlcnJvcnMgaW4gcmVzdHJpY3RlZCBlbnZpcm9ubWVudHNcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hHYW1lcGFkQWN0aXZlKGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICghd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWQpIHJldHVybjtcbiAgICBpZiAoYWN0aXZlKSB7XG4gICAgICB3aW5kb3cucGlsbG93Zm9ydC5nYW1lcGFkLnNldENvbnRyb2xzKHtcbiAgICAgICAgZHBhZDogJ2Fycm93cycsXG4gICAgICAgIGE6IHsgbGFiZWw6ICdcdTU2REVcdTkwN0YnLCBrZXk6ICdTcGFjZScgfSxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB3aW5kb3cucGlsbG93Zm9ydC5nYW1lcGFkLnNldENvbnRyb2xzKG51bGwpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gU2FmZSBmYWxsYmFjayBpZiBnYW1lcGFkIFNESyB1bmF2YWlsYWJsZVxuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQVVBLEtBQUMsV0FBVztBQUVWO0FBU0EsVUFBSUEsZ0JBQWUsV0FBVztBQUM1QixhQUFLLEtBQUs7QUFBQSxNQUNaO0FBQ0EsTUFBQUEsY0FBYSxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQUt2QixNQUFNLFdBQVc7QUFDZixjQUFJLE9BQU8sUUFBUUM7QUFHbkIsZUFBSyxXQUFXO0FBR2hCLGVBQUssa0JBQWtCLENBQUM7QUFDeEIsZUFBSyxnQkFBZ0I7QUFHckIsZUFBSyxVQUFVLENBQUM7QUFDaEIsZUFBSyxTQUFTLENBQUM7QUFDZixlQUFLLFNBQVM7QUFDZCxlQUFLLFVBQVU7QUFDZixlQUFLLGdCQUFnQjtBQUNyQixlQUFLLGFBQWMsT0FBTyxXQUFXLGVBQWUsT0FBTyxZQUFhLE9BQU8sWUFBWTtBQUczRixlQUFLLGFBQWE7QUFDbEIsZUFBSyxVQUFVO0FBQ2YsZUFBSyxnQkFBZ0I7QUFDckIsZUFBSyxjQUFjO0FBQ25CLGVBQUssTUFBTTtBQUdYLGVBQUssYUFBYTtBQUdsQixlQUFLLE9BQU87QUFFWixpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFPQSxRQUFRLFNBQVMsS0FBSztBQUNwQixjQUFJLE9BQU8sUUFBUUE7QUFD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bUJBQW1CO0FBQ3hCLGVBQUssU0FBUyxPQUFPLEtBQUssT0FBTyxLQUFLLE1BQU07QUFBQSxRQUM5QztBQUFBLE1BQ0Y7QUFBQSxNQUNBLFlBQVksTUFBTTtBQUNoQixhQUFLLGNBQWM7QUFDbkIsYUFBSyxhQUFhO0FBQ2xCLGFBQUssU0FBUyxPQUFPLEtBQUssT0FBTyxLQUFLLE1BQU07QUFBQSxNQUM5QztBQUFBLE1BQ0EsYUFBYSxNQUFNLEtBQUssWUFBWTtBQUFBLE1BQ3BDLHNCQUFzQixDQUFDLFFBQXFCLGFBQzFDLEtBQUsscUJBQXFCLFFBQVEsUUFBUTtBQUFBLElBQzlDO0FBQUEsRUFDRjtBQUNGO0FBRUEsSUFBSSxlQUFlOyIsCiAgIm5hbWVzIjogWyJIb3dsZXJHbG9iYWwiLCAiSG93bGVyIiwgImUiLCAiaSIsICJIb3dsIiwgIlNvdW5kIiwgIlRIUkVFIiwgIkdMVEZMb2FkZXIiLCAiVEhSRUUiLCAiVEhSRUUiLCAiVEhSRUUiLCAiTUFYX1NQQVJLTEVTIiwgIlRIUkVFIiwgIk1BWF9DT05GRVRUSSIsICJHTFRGTG9hZGVyIiwgImlzUG9ydHJhaXQiXQp9Cg==
