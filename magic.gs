securityPassword = "password" //security password
gco = get_custom_object

PasswordGenerator={} //This class is from Roupi, slightly modified.
PasswordGenerator.init=function(self, samples)
    self.classID = "PasswordGenerator"
	self.s=[]
	self.c={}
	for s in samples
		s=s.trim.upper
		if s.len>3 then self.s.push(s)
	end for
	for s in self.s
		for i in range(0,s.len-4)
			k=s[i:i+3]
			if self.c.hasIndex(k) then
				if self.c[k].indexOf(s[i+3])==null then self.c[k].push(s[i+3])
			else
				self.c[k]=[s[i+3]]
			end if
		end for
	end for
    self.passSet = {}
    self.passMap = {}
    return self
end function
PasswordGenerator.AllPasswords=function(self)
	r={}
	f={}
	for s in self.s
		for i in range(0,s.len-4)
			if f.hasIndex(s[i:i+3]) then f[s[i:i+3]][s.len]=1 else f[s[i:i+3]]={s.len:1}
		end for
	end for
	for e in f
		for l in e.value.indexes
			self.r(l,e.key,r)
		end for
	end for
	for s in r.indexes
		if s.len<5 then continue
		a=s[0]
		b=s[1]
		if a == b or "HRL'AEIOU".indexOf(b) == null and "AEIOUS".indexOf(a) == null and ["CH","MC"].indexOf(a + b) == null then s = s[1] + s[2:].lower else s = s[0] + s[1:].lower
		self.passSet[s] = 1
        self.passSet[lower(s)] = 1
	end for
	return indexes(self.passSet)
end function
PasswordGenerator.r=function(self, l,s,o)
	c=s[s.len-3:]
	if self.c.hasIndex(c) and s.len<l then
		for c in self.c[c]
			self.r(l,s+c,o)
		end for
	else
		o[s]=1
	end if
end function
PasswordGenerator.passwords = function(self)
    ret = indexes(self.passSet) + values(self.passMap)
    if ret then return ret else return self.AllPasswords
end function
PasswordGenerator.decipher = function(self, ciphered)
    self.passwords
    if hasIndex(self.passMap, ciphered) then return self.passMap[ciphered]
    while len(self.passSet)
        newPlain = pop(self.passSet)
        newCiphered = md5(newPlain)
        self.passMap[newCiphered] = newPlain
        if newCiphered == ciphered then return newPlain
    end while
    return ""
end function

BasicCommands = {}
BasicCommands.help = {"description": "Print this message."}
BasicCommands.help.func = function(commandHandler)
    ret = function(args)
        text = ""
        for commandName in indexes(commandHandler.commands)
            text = text + "<b>" + commandName + "</b>" + (" " * (12 - len(commandName))) + char(9) + "-> " + commandHandler.commands[commandName].description + char(10)
        end for
        return text
    end function
    return @ret
end function
BasicCommands.exit = {"description": "Exit tool."}
BasicCommands.exit.func = function(commandHandler)
    ret = function(args)
        return exit("Exiting...")
    end function
    return @ret
end function
BasicCommands.clear = {"description": "Clear your screen."}
BasicCommands.clear.func = function(commandHandler)
    ret = function(args)
        return clear_screen
    end function
    return @ret
end function
BasicCommands.token = {"description": "Print your token."}
BasicCommands.token.func = function(commandHandler)
    ret = function(args)
        return md5(securityPassword + current_date)
    end function
    return @ret
end function
BasicCommands.hash = {"description": "Use rainbow table to decipher NPC hash."}
BasicCommands.hash.func = function(commandHandler)
    ret = function(args)
        ret = []
        hashes = join(args, " ").replace(",", " ").replace(";", " ").replace(",", " ").split(" ")
        for hsh in hashes
            if not hsh then continue
            hsh = hsh.split(":")
            if len(hsh) <= 1 then ciphered = hsh[0] else ciphered = hsh[1]
            plain = passwordGenerator.decipher(ciphered)
            if len(hsh) >= 2 then push(ret, hsh[0] + ":" + plain) else push(ret, plain)
        end for
        return join(ret, char(10))
    end function
    return @ret
end function
BasicCommands.objects = {"description": "Print information about your objects. [index(optional)]: Change active ObjectHandler."}
BasicCommands.objects.func = function(commandHandler)
    ret = function(args)
        if len(args) and val(args[0]) then
            index = val(args[0]) - 1
            if not hasIndex(objects, index) then return null
            globals.activeHandler = globals.objects[index]
            return globals.activeHandler.objectHandler.unwarp
        end if
        text = ""
        for i in indexes(objects)
            objectHandler = objects[i].objectHandler
            text = text + (i + 1) + ". " + objectHandler.user + ":" + objectHandler.classID + " " + objectHandler.publicIp + ":" + objectHandler.localIp + char(10)
        end for
        return text
    end function
    return @ret
end function

FtpFileCommands = {}

FileCommands = {}

PComputerCommands = {}
PComputerCommands.methods = {"description": "Print PComputer available methods."}
PComputerCommands.methods.func = function(commandHandler)
    ret = function(args)
        methodList = indexes(commandHandler.objectHandler.pcomputer)
        remove(methodList, indexOf(methodList, "__isa"))
        remove(methodList, indexOf(methodList, "classID"))
        return methodList.join(" ")
    end function
    return @ret
end function
PComputerCommands.getfile = {"description": "Get a FileHandler if available."}
PComputerCommands.getfile.func = function(commandHandler)
    ret = function(args)
        if not hasIndex(commandHandler.objectHandler.pcomputer, "File") then return "File() not available!"
        file = commandHandler.objectHandler.pcomputer.File("/")        
        push(objects, (new CommandHandler).init((new FileHandler).init(file, commandHandler.objectHandler.publicIp, commandHandler.objectHandler.localIp)))
        return file
    end function
    return @ret
end function

FtpComputerCommands = {}

ComputerCommands = {}

FtpShellCommands = {}

ShellCommands = {}

ShellCommands.run = {"description": "Execute program. ""run Terminal.exe"" and ""Terminal.exe"" does the same."}
ShellCommands.run.func = function(commandHandler)
    ret = function(args)
        if not len(args) then return null
        for path in [commandHandler.objectHandler.currentPath, "/bin", "/usr/bin"]
            if typeof(commandHandler.objectHandler.computer.File(get_abs_path(args[0], path))) != "file" then continue
            return commandHandler.objectHandler.shell.launch(get_abs_path(args[0], path), join(args[1:], " "))
        end for
        return "Command not found."
    end function
    return @ret
end function

ShellCommands.terminal = {"description": "Starts terminal. Will terminate tool. Try ""Terminal.exe"" instead."}
ShellCommands.terminal.func = function(commandHandler)
    ret = function(args)
        return commandHandler.objectHandler.shell.start_terminal
    end function
    return @ret
end function

ShellCommands.jump = {"description": "Run a program with your token as params[0] and catch gco.ret = get_shell."}
ShellCommands.jump.func = function(commandHandler)
    ret = function(args)
        if not len(args) then return null
        gco.ret = null
        ret = commandHandler.commands.run.func([args[0], commandHandler.commands.token.func] + args[1:])
        if hasIndex(gco, "ret") and typeof(host_computer(@gco.ret)) == "computer" then
            if typeof(gco.ret) == "shell" then push(objects, (new CommandHandler).init((new ShellHandler).init(gco.ret))) else push(objects, (new CommandHandler).init((new FtpShellHandler).init(gco.ret)))
        end if
        return ret
    end function
    return @ret
end function

LocalCommands = {}
LocalCommands.remote = {"description": "Hack remote IP. [IP] [Port] [(Optional) InjectArg]"}
LocalCommands.remote.func = function(commandHandler)
    ret = function(args)
        if not self.metaxploit then return "metaxploit.so not loaded!"
        if len(args) <= 1 then return "Usage: [IP] [Port] [(Optional) InjectArg]"
        ip = args[0]
        if nslookup(ip) != "IP not found" then ip = nslookup(ip)
        port = to_int(args[1])
        if not port isa number then return ""
        if len(args) >= 3 then injectArg = args[2] else injectArg = ""
        netSession = self.metaxploit.net_use(ip, port)
        if typeof(netSession) != "NetSession" then netSession = self.metaxploit.net_use(ip, port) //To respawn certain kernel library.
        if typeof(netSession) != "NetSession" then return "Unable to establish net session."
        metaLib = netSession.dump_lib
        if not metaLib then return "Unable to dump metalib."
        forceLocal = false
        while true
            exploits = self.queryExploit(metaLib.version, metaLib.lib_name)
            if (not exploits) or forceLocal then
                exploits = self.scanMetaLib(metaLib)
                forceLocal = true
            end if
            if not exploits then return print("Unable to scan for exploits.")
            results = []
            for e in exploits.memorys
                print("<color=red>" + e.key + "</color>")
                for value in e.value
                    print(char(9) + "<color=white>" + value + "</color>")
                    object = metaLib.overflow(e.key, value, injectArg)
                    if (typeof(object) != "shell") and (typeof(object) != "computer") and (typeof(object) != "file") and (typeof(object) != "pcomputer") and (typeof(object) != "ftpshell") then continue
                    ips = libs.checkIp(object, targetIp, targetPort, current.router)
                    if not ips then continue
                    result = {"object":object, "user":libs.checkAccess(libs.toFile(object)), "addr":e.key, "valn":value, "localIp":ips.localIp, "publicIp":ips.publicIp, "router":ips.router}
                    results.push(result)
                end for
            end for
            toPrint = ""
            for result in results
                globals.objects.push(result)
                toPrint = toPrint + result.user + ":" + typeof(result.object) + " " + result.publicIp + " " + result.localIp + " " + result.addr + " " + result.valn + char(10)
            end for
            print(format_columns(toPrint))
            print("Type ""objects"" command to use exploit.")
            if not forceLocal then
                print("Perform a force local scan may find more exploits.")
                select = user_input("Enter ""f"" to force a local scan> ", false, true)
                if not lower(select) == "f" then break
                forceLocal = true
                continue
            end if
            break
        end while
    end function
    return @ret
end function
LocalCommands.local = {"description": "Hack local library. [Path] [(Optional) InjectArg]"}
LocalCommands.local.func = function(commandHandler)
    ret = function(args)
        if not self.metaxploit then return "metaxploit.so not loaded!"
        if len(args) <= 0 then return "Usage: [Path] [(Optional) InjectArg]"
        libPath = args[0]
        if len(args) >= 2 then injectArg = args[1] else injectArg = ""

    end function
    return @ret
end function
LocalCommands.brute = {"description": "Bruteforce NPC password with rainbow table."}
LocalCommands.brute.func = function(commandHandler)
    ret = function(args)
        if len(args) then user = args[0] else user = "root"
        for pass in passwordGenerator.passwords
            tryShell = get_shell(user, pass)
            if typeof(tryShell) != "shell" then continue
            push(objects, (new CommandHandler).init((new ShellHandler).init(tryShell)))
            return tryShell
        end for
        return null
    end function
    return @ret
end function
LocalCommands.su = {"description": "Get a shell for a different user. Default to root. [pass|user@pass]"}
LocalCommands.su.func = function(commandHandler)
    ret = function(args)
        if not len(args) then return null
        if indexOf(args[0], "@") == null then
            user = "root"
            pass = args[0]
        else
            user = split(args[0], "@")
            pass = user[1]
            user = user[0]
        end if
        tryShell = get_shell(user, pass)
        if typeof(tryShell) != "shell" then return null
        push(objects, (new CommandHandler).init((new ShellHandler).init(tryShell)))
        return tryShell
    end function
    return @ret
end function
LocalCommands.hash = {"description": "Use decipher and rainbow table to decipher NPC hash."}
LocalCommands.hash.func = function(commandHandler)
    ret = function(args)
        ret = []
        hashes = join(args, " ").replace(",", " ").replace(";", " ").replace(",", " ").split(" ")
        for hsh in hashes
            if not hsh then continue
            hsh = hsh.split(":")
            if len(hsh) <= 1 then ciphered = hsh[0] else ciphered = hsh[1]
            plain = passwordGenerator.decipher(ciphered)
            if not plain and commandHandler.objectHandler.crypto then plain = commandHandler.objectHandler.crypto.decipher(ciphered)
            if len(hsh) >= 2 then push(ret, hsh[0] + ":" + plain) else push(ret, plain)
        end for
        return join(ret, char(10))
    end function
    return @ret
end function

ObjectHandler = {}
ObjectHandler.unwarp = function(self)
    return null
end function

FtpFileHandler = new ObjectHandler  //FIXME
FtpFileHandler.init = function(self, ftpfile, publicIp, localIp)
    self.classID = "FtpFileHandler"
    self.path = ftpfile.path
    self.ftpfiles = {ftpfile.path: ftpfile}
    self.publicIp = publicIp
    self.localIp = localIp
    while file.parent
        self.files[file.parent.path] = file.parent
        file = file.parent
    end while
    return self.refresh
end function
FtpFileHandler.unwarp = function(self)
    return self.ftpfile
end function
FtpFileHandler.getAbsPath = function(self, path)
    return get_abs_path(path, self.currentPath)
end function
FtpFileHandler.currentPath = function(self)
    return self.path
end function
FtpFileHandler.changeDir = function(self, path)
    self.refresh
    if not hasIndex(self.ftpfiles, self.getAbsPath(path)) then return false
    self.path = self.getAbsPath(path)
    return true
end function
FtpFileHandler.refresh = function(self)
    self.enumerateFileSystem.removeDeletedFile
    self.user = self.getUser
    if not hasIndex(self.files, self.currentPath) then self.path = "/" //Always exists.
    if not hasIndex(self.files, "/") then exit("<color=red>OH NO '/' PATH INVALID KURO RUINED EVERYONE'S SCRIPT AGAIN.</color>")
    return self
end function
FtpFileHandler.removeDeletedFile = function(self)
    for filePath in indexes(self.files)
        if self.files[filePath].name == null then remove(self.files, filePath)
    end for
    return self
end function
FtpFileHandler.enumerateFileSystem = function(self)
    lst = values(self.files)
    i = 0
    while i < len(lst)
        if lst[i].is_folder and lst[i].has_permission("r") then lst = lst + lst[i].get_folders + lst[i].get_files
        self.files[lst[i].path] = lst[i]
        i = i + 1
    end while
    return self
end function
FtpFileHandler.canAccessEntireFileSystem = function(self)
    for file in value(self.files)
        if (not file.has_permission("r")) or (not file.has_permission("w")) then return false
    end for
    return true
end function
FtpFileHandler.getUser = function(self)
    if self.isRoot then return "root"
    if not hasIndex(self.files, "/home") then return "unknown"
    found = false
    for filePath in indexes(self.files)
        if filePath[:6] != "/home/" then continue
        found = true
        if self.files[filePath].has_permission("r") and self.files[filePath].has_permission("w") then return self.files[filePath].name
    end for
    if found then return "guest"
    return "unknown"
end function
FtpFileHandler.isRoot = function(self)
    return self.canAccessEntireFileSystem
end function
FtpFileHandler.isGuest = function(self)
    return not self.isRoot
end function

FileHandler = new ObjectHandler
FileHandler.init = function(self, file, publicIp, localIp)
    self.classID = "FileHandler"
    self.path = file.path
    self.files = {file.path: file}
    self.publicIp = publicIp
    self.localIp = localIp
    while file.parent
        self.files[file.parent.path] = file.parent
        file = file.parent
    end while
    return self.refresh
end function
FileHandler.unwarp = function(self)
    return self.files["/"]
end function
FileHandler.getAbsPath = function(self, path)
    return get_abs_path(path, self.currentPath)
end function
FileHandler.currentPath = function(self)
    return self.path
end function
FileHandler.changeDir = function(self, path)
    self.refresh
    if not hasIndex(self.files, self.getAbsPath(path)) then return false
    self.path = self.getAbsPath(path)
    return true
end function
FileHandler.refresh = function(self)
    self.enumerateFileSystem.removeDeletedFile
    self.user = self.getUser
    if not hasIndex(self.files, self.currentPath) then self.path = "/" //Always exists.
    if not hasIndex(self.files, "/") then exit("<color=red>OH NO '/' PATH INVALID KURO RUINED EVERYONE'S SCRIPT AGAIN.</color>")
    return self
end function
FileHandler.removeDeletedFile = function(self)
    for filePath in indexes(self.files)
        if self.files[filePath].name == null then remove(self.files, filePath)
    end for
    return self
end function
FileHandler.enumerateFileSystem = function(self)
    lst = values(self.files)
    i = 0
    while i < len(lst)
        if lst[i].is_folder and lst[i].has_permission("r") then lst = lst + lst[i].get_folders + lst[i].get_files
        self.files[lst[i].path] = lst[i]
        i = i + 1
    end while
    return self
end function
FileHandler.canAccessEntireFileSystem = function(self)
    for file in value(self.files)
        if (not file.has_permission("r")) or (not file.has_permission("w")) then return false
    end for
    return true
end function
FileHandler.getUser = function(self)
    if self.isRoot then return "root"
    if not hasIndex(self.files, "/home") then return "unknown"
    found = false
    for filePath in indexes(self.files)
        if filePath[:6] != "/home/" then continue
        found = true
        if self.files[filePath].has_permission("r") and self.files[filePath].has_permission("w") then return self.files[filePath].name
    end for
    if found then return "guest"
    return "unknown"
end function
FileHandler.isRoot = function(self)
    return self.canAccessEntireFileSystem
end function
FileHandler.isGuest = function(self)
    return not self.isRoot
end function

PComputerHandler = new ObjectHandler //FIXME
PComputerHandler.init = function(self, pcomputer, publicIp, localIp)
    self.path = "NULL"
    self.publicIp = publicIp
    self.localIp = localIp
    self.hardcodedFilePath = {"/": 1, "/etc": 1, "/etc/apt": 1, "/etc/apt/sources.txt": 1, "/etc/apt/aptcache.bin": 1, "/etc/passwd": 1, "/etc/init.d": 1, "/etc/xorg.conf": 1, "/etc/fstab": 1, "/lib": 1, "/lib/libssh.so": 1, "/lib/libftp.so": 1, "/lib/libhttp.so": 1, "/lib/libsql.so": 1, "/lib/libsmtp.so": 1, "/lib/libcam.so": 1, "/lib/librshell.so": 1, "/lib/librepository.so": 1, "/lib/blockchain.so": 1, "/lib/libadb.so": 1, "/lib/libsmartappliance.so": 1, "/lib/kernel_router.so": 1, "/lib/aptclient.so": 1, "/lib/metaxploit.so": 1, "/lib/crypto.so": 1, "/lib/kernel_module.so": 1, "/lib/init.so": 1, "/lib/net.so": 1, "/lib/libtrafficnet.so": 1, "/sys": 1, "/sys/xorg.sys": 1, "/sys/config.sys": 1, "/sys/network.cfg": 1, "/root": 1, "/root/Desktop": 1, "/root/Downloads": 1, "/root/Config": 1, "/root/Config/Browser.txt": 1, "/root/Config/Bank.txt": 1, "/root/Config/Mail.txt": 1, "/root/Config/Map.conf": 1, "/root/.Trash": 1, "/root/libssh.so": 1, "/root/libftp.so": 1, "/root/libhttp.so": 1, "/root/libsql.so": 1, "/root/libsmtp.so": 1, "/root/libcam.so": 1, "/root/librshell.so": 1, "/root/librepository.so": 1, "/root/blockchain.so": 1, "/root/libadb.so": 1, "/root/libsmartappliance.so": 1, "/root/kernel_router.so": 1, "/root/aptclient.so": 1, "/root/metaxploit.so": 1, "/root/crypto.so": 1, "/root/kernel_module.so": 1, "/root/init.so": 1, "/root/net.so": 1, "/root/libtrafficnet.so": 1, "/root/myprogram": 1, "/root/repository-server": 1, "/root/ssh-server": 1, "/root/ftp-server": 1, "/root/http-server": 1, "/root/rshell-server": 1, "/root/0": 1, "/root/1": 1, "/root/2": 1, "/root/3": 1, "/root/4": 1, "/root/5": 1, "/root/6": 1, "/root/7": 1, "/root/8": 1, "/root/9": 1, "/root/a": 1, "/root/b": 1, "/root/c": 1, "/root/d": 1, "/root/e": 1, "/root/f": 1, "/root/g": 1, "/root/h": 1, "/root/i": 1, "/root/j": 1, "/root/k": 1, "/root/l": 1, "/root/m": 1, "/root/n": 1, "/root/o": 1, "/root/p": 1, "/root/q": 1, "/root/r": 1, "/root/s": 1, "/root/t": 1, "/root/u": 1, "/root/v": 1, "/root/w": 1, "/root/x": 1, "/root/y": 1, "/root/z": 1, "/root/A": 1, "/root/B": 1, "/root/C": 1, "/root/D": 1, "/root/E": 1, "/root/F": 1, "/root/G": 1, "/root/H": 1, "/root/I": 1, "/root/J": 1, "/root/K": 1, "/root/L": 1, "/root/M": 1, "/root/N": 1, "/root/O": 1, "/root/P": 1, "/root/Q": 1, "/root/R": 1, "/root/S": 1, "/root/T": 1, "/root/U": 1, "/root/V": 1, "/root/W": 1, "/root/X": 1, "/root/Y": 1, "/root/Z": 1, "/root/FileExplorer.exe": 1, "/root/Terminal.exe": 1, "/root/Browser.exe": 1, "/root/Notepad.exe": 1, "/root/Settings.exe": 1, "/root/LogViewer.exe": 1, "/root/CodeEditor.exe": 1, "/root/ImageViewer.exe": 1, "/root/PDFReader.exe": 1, "/root/Map.exe": 1, "/root/Manual.exe": 1, "/root/ScanLan.exe": 1, "/root/Chat.exe": 1, "/root/Stocks.exe": 1, "/root/News.exe": 1, "/root/ExploitReport.exe": 1, "/root/HiringManager.exe": 1, "/root/ConfigCompany.exe": 1, "/root/ConfigLan.exe": 1, "/root/Mail.exe": 1, "/root/AdminMonitor.exe": 1, "/home": 1, "/home/guest": 1, "/home/guest/Desktop": 1, "/home/guest/Downloads": 1, "/home/guest/Config": 1, "/home/guest/Config/Browser.txt": 1, "/home/guest/Config/Bank.txt": 1, "/home/guest/Config/Mail.txt": 1, "/home/guest/Config/Map.conf": 1, "/home/guest/.Trash": 1, "/home/guest/libssh.so": 1, "/home/guest/libftp.so": 1, "/home/guest/libhttp.so": 1, "/home/guest/libsql.so": 1, "/home/guest/libsmtp.so": 1, "/home/guest/libcam.so": 1, "/home/guest/librshell.so": 1, "/home/guest/librepository.so": 1, "/home/guest/blockchain.so": 1, "/home/guest/libadb.so": 1, "/home/guest/libsmartappliance.so": 1, "/home/guest/kernel_router.so": 1, "/home/guest/aptclient.so": 1, "/home/guest/metaxploit.so": 1, "/home/guest/crypto.so": 1, "/home/guest/kernel_module.so": 1, "/home/guest/init.so": 1, "/home/guest/net.so": 1, "/home/guest/libtrafficnet.so": 1, "/home/guest/myprogram": 1, "/home/guest/repository-server": 1, "/home/guest/ssh-server": 1, "/home/guest/ftp-server": 1, "/home/guest/http-server": 1, "/home/guest/rshell-server": 1, "/home/guest/0": 1, "/home/guest/1": 1, "/home/guest/2": 1, "/home/guest/3": 1, "/home/guest/4": 1, "/home/guest/5": 1, "/home/guest/6": 1, "/home/guest/7": 1, "/home/guest/8": 1, "/home/guest/9": 1, "/home/guest/a": 1, "/home/guest/b": 1, "/home/guest/c": 1, "/home/guest/d": 1, "/home/guest/e": 1, "/home/guest/f": 1, "/home/guest/g": 1, "/home/guest/h": 1, "/home/guest/i": 1, "/home/guest/j": 1, "/home/guest/k": 1, "/home/guest/l": 1, "/home/guest/m": 1, "/home/guest/n": 1, "/home/guest/o": 1, "/home/guest/p": 1, "/home/guest/q": 1, "/home/guest/r": 1, "/home/guest/s": 1, "/home/guest/t": 1, "/home/guest/u": 1, "/home/guest/v": 1, "/home/guest/w": 1, "/home/guest/x": 1, "/home/guest/y": 1, "/home/guest/z": 1, "/home/guest/A": 1, "/home/guest/B": 1, "/home/guest/C": 1, "/home/guest/D": 1, "/home/guest/E": 1, "/home/guest/F": 1, "/home/guest/G": 1, "/home/guest/H": 1, "/home/guest/I": 1, "/home/guest/J": 1, "/home/guest/K": 1, "/home/guest/L": 1, "/home/guest/M": 1, "/home/guest/N": 1, "/home/guest/O": 1, "/home/guest/P": 1, "/home/guest/Q": 1, "/home/guest/R": 1, "/home/guest/S": 1, "/home/guest/T": 1, "/home/guest/U": 1, "/home/guest/V": 1, "/home/guest/W": 1, "/home/guest/X": 1, "/home/guest/Y": 1, "/home/guest/Z": 1, "/home/guest/FileExplorer.exe": 1, "/home/guest/Terminal.exe": 1, "/home/guest/Browser.exe": 1, "/home/guest/Notepad.exe": 1, "/home/guest/Settings.exe": 1, "/home/guest/LogViewer.exe": 1, "/home/guest/CodeEditor.exe": 1, "/home/guest/ImageViewer.exe": 1, "/home/guest/PDFReader.exe": 1, "/home/guest/Map.exe": 1, "/home/guest/Manual.exe": 1, "/home/guest/ScanLan.exe": 1, "/home/guest/Chat.exe": 1, "/home/guest/Stocks.exe": 1, "/home/guest/News.exe": 1, "/home/guest/ExploitReport.exe": 1, "/home/guest/HiringManager.exe": 1, "/home/guest/ConfigCompany.exe": 1, "/home/guest/ConfigLan.exe": 1, "/home/guest/Mail.exe": 1, "/home/guest/AdminMonitor.exe": 1, "/var": 1, "/var/system.log": 1, "/bin": 1, "/bin/cd": 1, "/bin/ls": 1, "/bin/ps": 1, "/bin/pwd": 1, "/bin/ifconfig": 1, "/bin/iwconfig": 1, "/bin/iwlist": 1, "/bin/cat": 1, "/bin/rm": 1, "/bin/mv": 1, "/bin/cp": 1, "/bin/ssh": 1, "/bin/ftp": 1, "/bin/mkdir": 1, "/bin/rmdir": 1, "/bin/chmod": 1, "/bin/reboot": 1, "/bin/whois": 1, "/bin/sudo": 1, "/bin/useradd": 1, "/bin/userdel": 1, "/bin/passwd": 1, "/bin/nslookup": 1, "/bin/build": 1, "/bin/touch": 1, "/bin/chown": 1, "/bin/chgrp": 1, "/bin/groupadd": 1, "/bin/groupdel": 1, "/bin/groups": 1, "/bin/kill": 1, "/bin/ping": 1, "/bin/apt-get": 1, "/bin/man": 1, "/bin/whoami": 1, "/bin/ln": 1, "/bin/scp": 1, "/bin/airmon": 1, "/bin/aireplay": 1, "/bin/aircrack": 1, "/bin/nmap": 1, "/bin/wallet": 1, "/bin/bash": 1, "/bin/0": 1, "/bin/1": 1, "/bin/2": 1, "/bin/3": 1, "/bin/4": 1, "/bin/5": 1, "/bin/6": 1, "/bin/7": 1, "/bin/8": 1, "/bin/9": 1, "/bin/a": 1, "/bin/b": 1, "/bin/c": 1, "/bin/d": 1, "/bin/e": 1, "/bin/f": 1, "/bin/g": 1, "/bin/h": 1, "/bin/i": 1, "/bin/j": 1, "/bin/k": 1, "/bin/l": 1, "/bin/m": 1, "/bin/n": 1, "/bin/o": 1, "/bin/p": 1, "/bin/q": 1, "/bin/r": 1, "/bin/s": 1, "/bin/t": 1, "/bin/u": 1, "/bin/v": 1, "/bin/w": 1, "/bin/x": 1, "/bin/y": 1, "/bin/z": 1, "/bin/A": 1, "/bin/B": 1, "/bin/C": 1, "/bin/D": 1, "/bin/E": 1, "/bin/F": 1, "/bin/G": 1, "/bin/H": 1, "/bin/I": 1, "/bin/J": 1, "/bin/K": 1, "/bin/L": 1, "/bin/M": 1, "/bin/N": 1, "/bin/O": 1, "/bin/P": 1, "/bin/Q": 1, "/bin/R": 1, "/bin/S": 1, "/bin/T": 1, "/bin/U": 1, "/bin/V": 1, "/bin/W": 1, "/bin/X": 1, "/bin/Y": 1, "/bin/Z": 1, "/usr": 1, "/usr/bin": 1, "/usr/bin/FileExplorer.exe": 1, "/usr/bin/Terminal.exe": 1, "/usr/bin/Browser.exe": 1, "/usr/bin/Notepad.exe": 1, "/usr/bin/Settings.exe": 1, "/usr/bin/LogViewer.exe": 1, "/usr/bin/CodeEditor.exe": 1, "/usr/bin/ImageViewer.exe": 1, "/usr/bin/PDFReader.exe": 1, "/usr/bin/Map.exe": 1, "/usr/bin/Manual.exe": 1, "/usr/bin/ScanLan.exe": 1, "/usr/bin/Chat.exe": 1, "/usr/bin/Stocks.exe": 1, "/usr/bin/News.exe": 1, "/usr/bin/ExploitReport.exe": 1, "/usr/bin/HiringManager.exe": 1, "/usr/bin/ConfigCompany.exe": 1, "/usr/bin/ConfigLan.exe": 1, "/usr/bin/Mail.exe": 1, "/usr/bin/AdminMonitor.exe": 1, "/boot": 1, "/boot/System.map": 1, "/boot/initrd.img": 1, "/boot/kernel.img": 1, "/server": 1, "/server/conf": 1, "/server/conf/sshd.conf": 1, "/server/conf/httpd.conf": 1, "/server/conf/ftpd.conf": 1, "/server/conf/repod.conf": 1, "/server/conf/rshelld.conf": 1, "/server/aptfiles": 1, "/server/aptfiles/helloworld": 1, "/server/aptfiles/heythere": 1, "/server/sshd": 1, "/server/encode.src": 1, "/server/decode.bin": 1, "/server/httpd": 1, "/server/ftpd": 1, "/server/repod": 1, "/server/rshelld": 1, "/server/smtpd": 1, "/server/criminald": 1, "/server/employeed": 1, "/server/bankd": 1, "/Public": 1, "/Public/htdocs": 1, "/Public/htdocs/downloads": 1, "/Public/htdocs/website.html": 1, "/Public/Downloads": 1}
    self.pcomputer = pcomputer
    self.classID = "PComputerHandler"
    return self
end function
PComputerHandler.unwarp = function(self)
    return self.pcomputer
end function
PComputerHandler.currentPath = function(self)
    return self.path
end function

FtpComputerHandler = new FtpFileHandler //FIXME
FtpComputerHandler.init = function(self, ftpcomputer, publicIp, localIp)
    self.ftpcomputer = ftpcomputer
    super.init(ftpcomputer.File("/"), publicIp, localIp)
    self.classID = "FtpComputerHandler"
    return self
end function
FtpShellHandler.unwarp = function(self)
    return self.ftpcomputer
end function

ComputerHandler = new FileHandler
ComputerHandler.init = function(self, computer)
    self.hardcodedFilePath = {"/": 1, "/etc": 1, "/etc/apt": 1, "/etc/apt/sources.txt": 1, "/etc/apt/aptcache.bin": 1, "/etc/passwd": 1, "/etc/init.d": 1, "/etc/xorg.conf": 1, "/etc/fstab": 1, "/lib": 1, "/lib/libssh.so": 1, "/lib/libftp.so": 1, "/lib/libhttp.so": 1, "/lib/libsql.so": 1, "/lib/libsmtp.so": 1, "/lib/libcam.so": 1, "/lib/librshell.so": 1, "/lib/librepository.so": 1, "/lib/blockchain.so": 1, "/lib/libadb.so": 1, "/lib/libsmartappliance.so": 1, "/lib/kernel_router.so": 1, "/lib/aptclient.so": 1, "/lib/metaxploit.so": 1, "/lib/crypto.so": 1, "/lib/kernel_module.so": 1, "/lib/init.so": 1, "/lib/net.so": 1, "/lib/libtrafficnet.so": 1, "/sys": 1, "/sys/xorg.sys": 1, "/sys/config.sys": 1, "/sys/network.cfg": 1, "/root": 1, "/root/Desktop": 1, "/root/Downloads": 1, "/root/Config": 1, "/root/Config/Browser.txt": 1, "/root/Config/Bank.txt": 1, "/root/Config/Mail.txt": 1, "/root/Config/Map.conf": 1, "/root/.Trash": 1, "/root/libssh.so": 1, "/root/libftp.so": 1, "/root/libhttp.so": 1, "/root/libsql.so": 1, "/root/libsmtp.so": 1, "/root/libcam.so": 1, "/root/librshell.so": 1, "/root/librepository.so": 1, "/root/blockchain.so": 1, "/root/libadb.so": 1, "/root/libsmartappliance.so": 1, "/root/kernel_router.so": 1, "/root/aptclient.so": 1, "/root/metaxploit.so": 1, "/root/crypto.so": 1, "/root/kernel_module.so": 1, "/root/init.so": 1, "/root/net.so": 1, "/root/libtrafficnet.so": 1, "/root/myprogram": 1, "/root/repository-server": 1, "/root/ssh-server": 1, "/root/ftp-server": 1, "/root/http-server": 1, "/root/rshell-server": 1, "/root/0": 1, "/root/1": 1, "/root/2": 1, "/root/3": 1, "/root/4": 1, "/root/5": 1, "/root/6": 1, "/root/7": 1, "/root/8": 1, "/root/9": 1, "/root/a": 1, "/root/b": 1, "/root/c": 1, "/root/d": 1, "/root/e": 1, "/root/f": 1, "/root/g": 1, "/root/h": 1, "/root/i": 1, "/root/j": 1, "/root/k": 1, "/root/l": 1, "/root/m": 1, "/root/n": 1, "/root/o": 1, "/root/p": 1, "/root/q": 1, "/root/r": 1, "/root/s": 1, "/root/t": 1, "/root/u": 1, "/root/v": 1, "/root/w": 1, "/root/x": 1, "/root/y": 1, "/root/z": 1, "/root/A": 1, "/root/B": 1, "/root/C": 1, "/root/D": 1, "/root/E": 1, "/root/F": 1, "/root/G": 1, "/root/H": 1, "/root/I": 1, "/root/J": 1, "/root/K": 1, "/root/L": 1, "/root/M": 1, "/root/N": 1, "/root/O": 1, "/root/P": 1, "/root/Q": 1, "/root/R": 1, "/root/S": 1, "/root/T": 1, "/root/U": 1, "/root/V": 1, "/root/W": 1, "/root/X": 1, "/root/Y": 1, "/root/Z": 1, "/root/FileExplorer.exe": 1, "/root/Terminal.exe": 1, "/root/Browser.exe": 1, "/root/Notepad.exe": 1, "/root/Settings.exe": 1, "/root/LogViewer.exe": 1, "/root/CodeEditor.exe": 1, "/root/ImageViewer.exe": 1, "/root/PDFReader.exe": 1, "/root/Map.exe": 1, "/root/Manual.exe": 1, "/root/ScanLan.exe": 1, "/root/Chat.exe": 1, "/root/Stocks.exe": 1, "/root/News.exe": 1, "/root/ExploitReport.exe": 1, "/root/HiringManager.exe": 1, "/root/ConfigCompany.exe": 1, "/root/ConfigLan.exe": 1, "/root/Mail.exe": 1, "/root/AdminMonitor.exe": 1, "/home": 1, "/home/guest": 1, "/home/guest/Desktop": 1, "/home/guest/Downloads": 1, "/home/guest/Config": 1, "/home/guest/Config/Browser.txt": 1, "/home/guest/Config/Bank.txt": 1, "/home/guest/Config/Mail.txt": 1, "/home/guest/Config/Map.conf": 1, "/home/guest/.Trash": 1, "/home/guest/libssh.so": 1, "/home/guest/libftp.so": 1, "/home/guest/libhttp.so": 1, "/home/guest/libsql.so": 1, "/home/guest/libsmtp.so": 1, "/home/guest/libcam.so": 1, "/home/guest/librshell.so": 1, "/home/guest/librepository.so": 1, "/home/guest/blockchain.so": 1, "/home/guest/libadb.so": 1, "/home/guest/libsmartappliance.so": 1, "/home/guest/kernel_router.so": 1, "/home/guest/aptclient.so": 1, "/home/guest/metaxploit.so": 1, "/home/guest/crypto.so": 1, "/home/guest/kernel_module.so": 1, "/home/guest/init.so": 1, "/home/guest/net.so": 1, "/home/guest/libtrafficnet.so": 1, "/home/guest/myprogram": 1, "/home/guest/repository-server": 1, "/home/guest/ssh-server": 1, "/home/guest/ftp-server": 1, "/home/guest/http-server": 1, "/home/guest/rshell-server": 1, "/home/guest/0": 1, "/home/guest/1": 1, "/home/guest/2": 1, "/home/guest/3": 1, "/home/guest/4": 1, "/home/guest/5": 1, "/home/guest/6": 1, "/home/guest/7": 1, "/home/guest/8": 1, "/home/guest/9": 1, "/home/guest/a": 1, "/home/guest/b": 1, "/home/guest/c": 1, "/home/guest/d": 1, "/home/guest/e": 1, "/home/guest/f": 1, "/home/guest/g": 1, "/home/guest/h": 1, "/home/guest/i": 1, "/home/guest/j": 1, "/home/guest/k": 1, "/home/guest/l": 1, "/home/guest/m": 1, "/home/guest/n": 1, "/home/guest/o": 1, "/home/guest/p": 1, "/home/guest/q": 1, "/home/guest/r": 1, "/home/guest/s": 1, "/home/guest/t": 1, "/home/guest/u": 1, "/home/guest/v": 1, "/home/guest/w": 1, "/home/guest/x": 1, "/home/guest/y": 1, "/home/guest/z": 1, "/home/guest/A": 1, "/home/guest/B": 1, "/home/guest/C": 1, "/home/guest/D": 1, "/home/guest/E": 1, "/home/guest/F": 1, "/home/guest/G": 1, "/home/guest/H": 1, "/home/guest/I": 1, "/home/guest/J": 1, "/home/guest/K": 1, "/home/guest/L": 1, "/home/guest/M": 1, "/home/guest/N": 1, "/home/guest/O": 1, "/home/guest/P": 1, "/home/guest/Q": 1, "/home/guest/R": 1, "/home/guest/S": 1, "/home/guest/T": 1, "/home/guest/U": 1, "/home/guest/V": 1, "/home/guest/W": 1, "/home/guest/X": 1, "/home/guest/Y": 1, "/home/guest/Z": 1, "/home/guest/FileExplorer.exe": 1, "/home/guest/Terminal.exe": 1, "/home/guest/Browser.exe": 1, "/home/guest/Notepad.exe": 1, "/home/guest/Settings.exe": 1, "/home/guest/LogViewer.exe": 1, "/home/guest/CodeEditor.exe": 1, "/home/guest/ImageViewer.exe": 1, "/home/guest/PDFReader.exe": 1, "/home/guest/Map.exe": 1, "/home/guest/Manual.exe": 1, "/home/guest/ScanLan.exe": 1, "/home/guest/Chat.exe": 1, "/home/guest/Stocks.exe": 1, "/home/guest/News.exe": 1, "/home/guest/ExploitReport.exe": 1, "/home/guest/HiringManager.exe": 1, "/home/guest/ConfigCompany.exe": 1, "/home/guest/ConfigLan.exe": 1, "/home/guest/Mail.exe": 1, "/home/guest/AdminMonitor.exe": 1, "/var": 1, "/var/system.log": 1, "/bin": 1, "/bin/cd": 1, "/bin/ls": 1, "/bin/ps": 1, "/bin/pwd": 1, "/bin/ifconfig": 1, "/bin/iwconfig": 1, "/bin/iwlist": 1, "/bin/cat": 1, "/bin/rm": 1, "/bin/mv": 1, "/bin/cp": 1, "/bin/ssh": 1, "/bin/ftp": 1, "/bin/mkdir": 1, "/bin/rmdir": 1, "/bin/chmod": 1, "/bin/reboot": 1, "/bin/whois": 1, "/bin/sudo": 1, "/bin/useradd": 1, "/bin/userdel": 1, "/bin/passwd": 1, "/bin/nslookup": 1, "/bin/build": 1, "/bin/touch": 1, "/bin/chown": 1, "/bin/chgrp": 1, "/bin/groupadd": 1, "/bin/groupdel": 1, "/bin/groups": 1, "/bin/kill": 1, "/bin/ping": 1, "/bin/apt-get": 1, "/bin/man": 1, "/bin/whoami": 1, "/bin/ln": 1, "/bin/scp": 1, "/bin/airmon": 1, "/bin/aireplay": 1, "/bin/aircrack": 1, "/bin/nmap": 1, "/bin/wallet": 1, "/bin/bash": 1, "/bin/0": 1, "/bin/1": 1, "/bin/2": 1, "/bin/3": 1, "/bin/4": 1, "/bin/5": 1, "/bin/6": 1, "/bin/7": 1, "/bin/8": 1, "/bin/9": 1, "/bin/a": 1, "/bin/b": 1, "/bin/c": 1, "/bin/d": 1, "/bin/e": 1, "/bin/f": 1, "/bin/g": 1, "/bin/h": 1, "/bin/i": 1, "/bin/j": 1, "/bin/k": 1, "/bin/l": 1, "/bin/m": 1, "/bin/n": 1, "/bin/o": 1, "/bin/p": 1, "/bin/q": 1, "/bin/r": 1, "/bin/s": 1, "/bin/t": 1, "/bin/u": 1, "/bin/v": 1, "/bin/w": 1, "/bin/x": 1, "/bin/y": 1, "/bin/z": 1, "/bin/A": 1, "/bin/B": 1, "/bin/C": 1, "/bin/D": 1, "/bin/E": 1, "/bin/F": 1, "/bin/G": 1, "/bin/H": 1, "/bin/I": 1, "/bin/J": 1, "/bin/K": 1, "/bin/L": 1, "/bin/M": 1, "/bin/N": 1, "/bin/O": 1, "/bin/P": 1, "/bin/Q": 1, "/bin/R": 1, "/bin/S": 1, "/bin/T": 1, "/bin/U": 1, "/bin/V": 1, "/bin/W": 1, "/bin/X": 1, "/bin/Y": 1, "/bin/Z": 1, "/usr": 1, "/usr/bin": 1, "/usr/bin/FileExplorer.exe": 1, "/usr/bin/Terminal.exe": 1, "/usr/bin/Browser.exe": 1, "/usr/bin/Notepad.exe": 1, "/usr/bin/Settings.exe": 1, "/usr/bin/LogViewer.exe": 1, "/usr/bin/CodeEditor.exe": 1, "/usr/bin/ImageViewer.exe": 1, "/usr/bin/PDFReader.exe": 1, "/usr/bin/Map.exe": 1, "/usr/bin/Manual.exe": 1, "/usr/bin/ScanLan.exe": 1, "/usr/bin/Chat.exe": 1, "/usr/bin/Stocks.exe": 1, "/usr/bin/News.exe": 1, "/usr/bin/ExploitReport.exe": 1, "/usr/bin/HiringManager.exe": 1, "/usr/bin/ConfigCompany.exe": 1, "/usr/bin/ConfigLan.exe": 1, "/usr/bin/Mail.exe": 1, "/usr/bin/AdminMonitor.exe": 1, "/boot": 1, "/boot/System.map": 1, "/boot/initrd.img": 1, "/boot/kernel.img": 1, "/server": 1, "/server/conf": 1, "/server/conf/sshd.conf": 1, "/server/conf/httpd.conf": 1, "/server/conf/ftpd.conf": 1, "/server/conf/repod.conf": 1, "/server/conf/rshelld.conf": 1, "/server/aptfiles": 1, "/server/aptfiles/helloworld": 1, "/server/aptfiles/heythere": 1, "/server/sshd": 1, "/server/encode.src": 1, "/server/decode.bin": 1, "/server/httpd": 1, "/server/ftpd": 1, "/server/repod": 1, "/server/rshelld": 1, "/server/smtpd": 1, "/server/criminald": 1, "/server/employeed": 1, "/server/bankd": 1, "/Public": 1, "/Public/htdocs": 1, "/Public/htdocs/downloads": 1, "/Public/htdocs/website.html": 1, "/Public/Downloads": 1}
    self.computer = computer
    super.init(computer.File("/"))
    self.classID = "ComputerHandler"
    return self
end function
ComputerHandler.unwarp = function(self)
    return self.computer
end function
ComputerHandler.changeDir = function(self, path)
    self.refresh
    if not self.computer.File(get_abs_path(path, self.path)) then return false
    self.files[self.getAbsPath(path)] = self.computer.File(self.getAbsPath(path))
    return true
end function
ComputerHandler.refresh = function(self)
    super.refresh
    self.publicIp = self.computer.public_ip
    self.localIp = self.computer.local_ip
    return self
end function
ComputerHandler.enumerateFileSystem = function(self)
    super.enumerateFileSystem
    for filePath in indexes(self.hardcodedFilePath)
        if hasIndex(self.files, filePath) then continue
        file = self.computer.File(filePath)
        if typeof(file) == "file" then self.files[filePath] = file
    end for
    for filePath in indexes(self.hardcodedFilePath)
        if not hasIndex(self.hardcodedFilePath, filePath) then self.hardcodedFilePath[filePath] = 1
    end for
    return self
end function
ComputerHandler.getUser = function(self)
    if self.isRoot then return "root"
    if self.isGuest then return "guest"
    ret = super.getUser
    if ret == "root" or ret == "guest" then return "unknown"
    return ret
end function
ComputerHandler.isRoot = function(self)
    return self.computer.delete_user(" ", 1) != "Denied. Only root user can execute this command."
end function
ComputerHandler.isGuest = function(self)
    return self.computer.connect_wifi(" ", " ", " ", " ") == "connect_wifi: permission denied. Guest users can not execute this method"
end function

FtpShellHandler = new FtpComputerHandler //FIXME
FtpShellHandler.init = function(self, ftpshell, publicIp, localIp)
    self.ftpshell = ftpshell
    super.init(ftpshell.host_computer, publicIp, localIp)
    self.classID = "FtpShellHandler"
    return self
end function
FtpShellHandler.unwarp = function(self)
    return self.ftpshell
end function

ShellHandler = new ComputerHandler
ShellHandler.init = function(self, shell)
    self.shell = shell
    super.init(shell.host_computer)
    self.classID = "ShellHandler"
    return self
end function
ShellHandler.unwarp = function(self)
    return self.shell
end function
ShellHandler.run = function(self, path, args)
    return self.shell.launch(get_abs_path(path, self.currentPath), args.join(" "))
end function

LocalHandler = new ShellHandler
LocalHandler.init = function(self)
    self.exploits = {}
    self.metaxploit = include_lib(current_path + "/metaxploit.so")
    if typeof(self.metaxploit) != "MetaxploitLib" then self.metaxploit = null
    self.crypto = include_lib(current_path + "/crypto.so")
    if typeof(self.crypto) != "cryptoLib" then self.crypto = null
    self.aptclient = include_lib(current_path + "/aptclient.so")
    if typeof(self.aptclient) != "aptclientLib" then self.aptclient = null
    self.blockchain = include_lib(current_path + "/blockchain.so")
    if typeof(self.blockchain) != "blockchainLib" then self.blockchain = null
    super.init(get_shell)
    self.classID = "LocalHandler"
    return self
end function
LocalHandler.scanMetaLib = function(self, metaLib)
    if not self.metaxploit then return null
    ret = {}
    ret.lib_name = lib_name(@metaLib)
    ret.version = version(@metaLib)
    ret.memorys = {}
    memorys = self.metaxploit.scan(@metaLib)
    for memory in memorys
        addresses = split(self.metaxploit.scan_address(@metaLib, memory), "Unsafe check:")
        ret.memorys[memory] = []
        for address in addresses
            if address == addresses[0] then continue
            value = address[indexOf(address, "<b>") + 3:indexOf(address, "</b>")].replace("\n", "")
            ret.memorys[memory] = ret.memorys[memory] + [value]
        end for
    end for
    if not hasIndex(self.exploits, ret.lib_name) then self.exploits[ret.lib_name] = {}
    self.exploits[ret.lib_name][ret.version] = ret
    return ret
end function
LocalHandler.queryExploit = function(self, libVersion, libName)
    if not self.metaxploit then return null
    if not hasIndex(self.exploit, libName) then return null
    if not hasIndex(self.exploit[libName], libVersion) then return null
    return self.exploits[libName][libVersion]
end function
LocalHandler.currentPath = function(self)
    self.path = current_path
    return current_path
end function
LocalHandler.changeDir = function(self, path)
    super.changeDir(path)
    cd(get_abs_path(path, self.path))
end function
LocalHandler.getUser = function(self)
    return active_user
end function
LocalHandler.isRoot = function(self)
    return self.getUser == "root"
end function
LocalHandler.isGuest = function(self)
    return self.getUser == "guest"
end function

CommandHandler = {}
CommandHandler.init = function(self, objectHandler)
    self.classID = "CommandHandler"
    self.registeredCommands = false
    self.objectHandler = objectHandler
    self.commands = {} + BasicCommands
    if objectHandler isa FileHandler then self.commands = self.commands + FileCommands
    if objectHandler isa PComputerHandler then self.commands = self.commands + PComputerCommands
    if objectHandler isa ComputerHandler then self.commands = self.commands + ComputerCommands
    if objectHandler isa FtpShellHandler then self.commands = self.commands + FtpShellCommands
    if objectHandler isa ShellHandler then self.commands = self.commands + ShellCommands
    if objectHandler isa LocalHandler then self.commands = self.commands + LocalCommands
    for commandName in indexes(self.commands)
        self.commands[commandName] = {} + self.commands[commandName]
        self.commands[commandName].func = self.commands[commandName].func(self)
    end for
    return self
end function
CommandHandler.executeCommand = function(self, cmdstring)
    if cmdstring.indexOf("(") != null or cmdstring.indexOf(")") != null or cmdstring.indexOf("[") != null or cmdstring.indexOf("]") != null or cmdstring.indexOf("{") != null or cmdstring.indexOf("}") != null or cmdstring.indexOf(";") != null or cmdstring.indexOf("\") != null or cmdstring.indexOf("""") != null or cmdstring.indexOf("//") != null then return print("Command invalid!")
    cmd = cmdstring.replace(char(9), " ").replace(char(10), " ").replace( char(13), " ").split(" ")
    while indexOf(cmd, " ") != null
        remove(cmd, indexOf(cmd, " "))
    end while
    if hasIndex(self.commands, cmd[0]) then return self.commands[cmd[0]].func(cmd[1:])
    if not self.objectHandler isa ShellHandler then return "Command not found."
    return self.commands.run.func(cmd[0:])
end function

prompt = function(objectHandler)
    return objectHandler.user + ":" + objectHandler.classID + "@" + objectHandler.publicIp + ":" + objectHandler.localIp + char(10) + "[" + objectHandler.currentPath + "]> "
end function

globals.passwordGenerator = (new PasswordGenerator).init("password,123456,12345678,1234,qwerty,12345,dragon,baseball,football,letmein,monkey,696969,abc123,mustang,michael,shadow,master,jennifer,111111,2000,jordan,superman,harley,1234567,hunter,trustno1,ranger,buster,thomas,tigger,robert,soccer,batman,test,pass,hockey,george,charlie,andrew,michelle,love,sunshine,jessica,6969,pepper,daniel,access,123456789,654321,joshua,maggie,starwars,silver,william,dallas,yankees,123123,ashley,666666,hello,amanda,orange,biteme,freedom,computer,sexy,thunder,nicole,ginger,heather,hammer,summer,corvette,taylor,austin,1111,merlin,matthew,121212,golfer,cheese,princess,martin,chelsea,patrick,richard,diamond,yellow,bigdog,secret,asdfgh,sparky,cowboy,camaro,anthony,matrix,falcon,iloveyou,bailey,guitar,jackson,purple,scooter,phoenix,aaaaaa,morgan,tigers,porsche,mickey,maverick,cookie,nascar,peanut,justin,131313,money,horny,samantha,panties,steelers,joseph,snoopy,boomer,whatever,iceman,smokey,gateway,dakota,cowboys,eagles,chicken,black,zxcvbn,please,andrea,ferrari,knight,hardcore,melissa,compaq,coffee,booboo,bitch,johnny,bulldog,xxxxxx,welcome,james,player,ncc1701,wizard,scooby,charles,junior,internet,mike,brandy,tennis,banana,monster,spider,lakers,miller,rabbit,enter,mercedes,brandon,steven,fender,john,yamaha,diablo,chris,boston,tiger,marine,chicago,rangers,gandalf,winter,bigtits,barney,edward,raiders,porn,badboy,blowme,spanky,bigdaddy,johnson,chester,london,midnight,blue,fishing,000000,hannah,slayer,11111111,rachel,sexsex,redsox,thx1138,asdf,marlboro,panther,zxcvbnm,arsenal,oliver,qazwsx,mother,victoria,7777777,jasper,angel,david,winner,crystal,golden,butthead,viking,jack,iwantu,shannon,murphy,angels,prince,cameron,girls,madison,wilson,carlos,hooters,willie,startrek,captain,maddog,jasmine,butter,booger,angela,golf,lauren,rocket,tiffany,theman,dennis,liverpoo,flower,forever,green,jackie,muffin,turtle,sophie,danielle,redskins,toyota,jason,sierra,winston,debbie,giants,packers,newyork,jeremy,casper,bubba,112233,sandra,lovers,mountain,united,cooper,driver,tucker,helpme,pookie,lucky,maxwell,8675309,bear,suckit,gators,5150,222222,shithead,jaguar,monica,fred,happy,hotdog,tits,gemini,lover,xxxxxxxx,777777,canada,nathan,victor,florida,88888888,nicholas,rosebud,metallic,doctor,trouble,success,stupid,tomcat,warrior,peaches,apples,fish,qwertyui,magic,buddy,dolphins,rainbow,gunner,987654,freddy,alexis,braves,2112,1212,xavier,dolphin,testing,bond007,member,calvin,voodoo,7777,samson,alex,apollo,fire,tester,walter,beavis,voyager,peter,porno,bonnie,rush2112,beer,apple,scorpio,jonathan,skippy,sydney,scott,red123,power,gordon,travis,beaver,star,flyers,232323,zzzzzz,steve,rebecca,scorpion,doggie,legend,ou812,yankee,blazer,bill,runner,birdie,bitches,555555,parker,topgun,asdfasdf,heaven,viper,animal,2222,bigboy,4444,arthur,baby,private,godzilla,donald,williams,lifehack,phantom,dave,rock,august,sammy,cool,brian,platinum,jake,bronco,paul,mark,frank,heka6w2,copper,billy,cumshot,garfield,willow,cunt,little,carter,slut,albert,69696969,kitten,super,jordan23,eagle1,shelby,america,11111,jessie,house,free,123321,chevy,bullshit,white,broncos,horney,surfer,nissan,999999,saturn,airborne,elephant,marvin,shit,action,adidas,qwert,kevin,1313,explorer,walker,police,christin,december,benjamin,wolf,sweet,therock,king,online,brooklyn,teresa,cricket,sharon,dexter,racing,penis,gregory,0000,teens,redwings,dreams,michigan,hentai,magnum,87654321,nothing,donkey,trinity,digital,333333,stella,cartman,guinness,123abc,speedy,buffalo,kitty,pimpin,eagle,einstein,kelly,nelson,nirvana,vampire,xxxx,playboy,louise,pumpkin,snowball,test123,girl,sucker,mexico,beatles,fantasy,ford,gibson,celtic,marcus,cherry,cassie,888888,natasha,sniper,chance,genesis,hotrod,reddog,alexande,college,jester,passw0rd,smith,lasvegas,carmen,slipknot,3333,death,kimberly,1q2w3e,eclipse,1q2w3e4r,stanley,samuel,drummer,homer,montana,music,aaaa,spencer,jimmy,carolina,colorado,creative,hello1,rocky,goober,friday,bollocks,scotty,abcdef,bubbles,hawaii,fluffy,mine,stephen,horses,thumper,5555,darkness,asdfghjk,pamela,boobies,buddha,vanessa,sandman,naughty,douglas,honda,matt,azerty,6666,shorty,money1,beach,loveme,4321,simple,poohbear,444444,badass,destiny,sarah,denise,vikings,lizard,melanie,assman,sabrina,nintendo,water,good,howard,time,123qwe,november,xxxxx,october,leather,bastard,young,101010,extreme,hard,password1,vincent,lacrosse,hotmail,spooky,amateur,alaska,badger,paradise,maryjane,poop,crazy,mozart,video,russell,vagina,spitfire,anderson,norman,eric,cherokee,cougar,barbara,long,420420,family,horse,enigma,allison,raider,brazil,blonde,jones,55555,dude,drowssap,jeff,school,marshall,lovely,1qaz2wsx,jeffrey,caroline,franklin,booty,molly,snickers,leslie,nipples,courtney,diesel,rocks,eminem,westside,suzuki,daddy,passion,hummer,ladies,zachary,frankie,elvis,reggie,alpha,suckme,simpson,patricia,147147,pirate,tommy,semperfi,jupiter,redrum,freeuser,wanker,stinky,ducati,paris,natalie,babygirl,bishop,windows,spirit,pantera,monday,patches,brutus,houston,smooth,penguin,marley,forest,cream,212121,flash,maximus,nipple,bobby,bradley,vision,pokemon,champion,fireman,indian,softball,picard,system,clinton,cobra,enjoy,lucky1,claire,claudia,boogie,timothy,marines,security,dirty,admin,wildcats,pimp,dancer,hardon,veronica,abcd1234,abcdefg,ironman,wolverin,remember,great,freepass,bigred,squirt,justice,francis,hobbes,kermit,pearljam,mercury,domino,9999,denver,brooke,rascal,hitman,mistress,simon,tony,bbbbbb,friend,peekaboo,naked,budlight,electric,sluts,stargate,saints,bondage,brittany,bigman,zombie,swimming,duke,qwerty1,babes,scotland,disney,rooster,brenda,mookie,swordfis,candy,duncan,olivia,hunting,blink182,alicia,8888,samsung,bubba1,whore,virginia,general,passport,aaaaaaaa,erotic,liberty,arizona,jesus,abcd,newport,skipper,rolltide,balls,happy1,galore,christ,weasel,242424,wombat,digger,classic,bulldogs,poopoo,accord,popcorn,turkey,jenny,amber,bunny,mouse,007007,titanic,liverpool,dreamer,everton,friends,chevelle,carrie,gabriel,psycho,nemesis,burton,pontiac,connor,eatme,lickme,roland,cumming,mitchell,ireland,lincoln,arnold,spiderma,patriots,goblue,devils,eugene,empire,asdfg,cardinal,brown,shaggy,froggy,qwer,kawasaki,kodiak,people,phpbb,light,54321,kramer,chopper,hooker,honey,whynot,lisa,baxter,adam,snake,ncc1701d,qqqqqq,airplane,britney,avalon,sandy,sugar,sublime,stewart,wildcat,raven,scarface,elizabet,123654,trucks,wolfpack,lawrence,raymond,american,alyssa,bambam,movie,woody,shaved,snowman,tiger1,chicks,raptor,1969,stingray,shooter,france,stars,madmax,kristen,sports,jerry,789456,garcia,simpsons,lights,ryan,looking,chronic,alison,hahaha,packard,hendrix,perfect,service,spring,srinivas,spike,katie,252525,oscar,brother,bigmac,suck,single,cannon,georgia,popeye,tattoo,texas,party,bullet,taurus,sailor,wolves,panthers,japan,strike,flowers,pussycat,chris1,loverboy,berlin,sticky,marina,tarheels,fisher,russia,connie,wolfgang,testtest,mature,bass,catch22,juice,michael1,159753,women,alpha1,trooper,hawkeye,head,freaky,dodgers,pakistan,machine,pyramid,vegeta,katana,moose,tinker,coyote,infinity,inside,letmein1,bang,control,hercules,morris,james1,tickle,outlaw,browns,billybob,pickle,test1,michele,antonio,sucks,pavilion,changeme,caesar,prelude,tanner,adrian,darkside,bowling,wutang,sunset,robbie,alabama,danger,zeppelin,juan,rusty,pppppp,nick,2001,ping,darkstar,madonna,qwe123,bigone,casino,cheryl,charlie1,mmmmmm,integra,wrangler,apache,tweety,qwerty12,bobafett,simone,none,business,sterling,trevor,transam,dustin,harvey,england,2323,seattle,ssssss,rose,harry,openup,pandora,trucker,wallace,indigo,storm,malibu,weed,review,babydoll,doggy,dilbert,pegasus,joker,catfish,flipper,valerie,herman,detroit,kenneth,cheyenne,bruins,stacey,smoke,joey,seven,marino,fetish,xfiles,wonder,stinger,pizza,babe,pretty,stealth,manutd,gracie,gundam,cessna,longhorn,presario,mnbvcxz,wicked,mustang1,victory,21122112,shelly,awesome,athena,q1w2e3r4,help,holiday,knicks,street,redneck,12341234,casey,gizmo,scully,dragon1,devildog,triumph,eddie,bluebird,shotgun,peewee,ronnie,angel1,daisy,special,metallica,madman,country,impala,lennon,roscoe,omega,access14,enterpri,miranda,search,smitty,blizzard,unicorn,tight,rick,ronald,asdf1234,harrison,trigger,truck,danny,home,winnie,beauty,thailand,1234567890,cadillac,castle,tyler,bobcat,buddy1,sunny,stones,asian,freddie,chuck,butt,loveyou,norton,hellfire,hotsex,indiana,short,panzer,lonewolf,trumpet,colors,blaster,12121212,fireball,logan,precious,aaron,elaine,jungle,atlanta,gold,corona,curtis,nikki,polaris,timber,theone,baller,chipper,orlando,island,skyline,dragons,dogs,benson,licker,goldie,engineer,kong,pencil,basketba,open,hornet,world,linda,barbie,chan,farmer,valentin,indians,larry,redman,foobar,travel,morpheus,bernie,target,141414,hotstuff,photos,laura,savage,holly,rocky1,dollar,turbo,design,newton,hottie,moon,202020,blondes,4128,lestat,avatar,future,goforit,random,abgrtyu,jjjjjj,q1w2e3,smiley,goldberg,express,zipper,wrinkle1,stone,andy,babylon,dong,powers,consumer,dudley,monkey1,serenity,samurai,99999999,skeeter,lindsay,joejoe,master1,aaaaa,chocolat,christia,birthday,stephani,tang,1234qwer,alfred,ball,98765432,maria,sexual,maxima,77777777,sampson,buckeye,highland,kristin,seminole,reaper,bassman,nugget,lucifer,airforce,nasty,watson,warlock,2121,philip,always,dodge,chrissy,burger,bird,snatch,missy,pink,gang,maddie,holmes,huskers,piglet,photo,joanne,hamilton,dodger,paladin,christy,chubby,buckeyes,hamlet,abcdefgh,bigfoot,sunday,manson,goldfish,garden,deftones,icecream,blondie,spartan,julie,harold,charger,brandi,stormy,sherry,pleasure,juventus,rodney,galaxy,holland,escort,zxcvb,planet,jerome,wesley,blues,song,peace,david1,ncc1701e,1966,51505150,cavalier,gambit,karen,sidney,ripper,oicu812,jamie,sister,marie,martha,nylons,aardvark,nadine,minnie,whiskey,bing,plastic,anal,babylon5,chang,savannah,loser,racecar,insane,yankees1,mememe,hansolo,chiefs,fredfred,freak,frog,salmon,concrete,yvonne,zxcv,shamrock,atlantis,warren,wordpass,julian,mariah,rommel,1010,harris,predator,sylvia,massive,cats,sammy1,mister,stud,marathon,rubber,ding,trunks,desire,montreal,justme,faster,kathleen,irish,1999,bertha,jessica1,alpine,sammie,diamonds,tristan,00000,swinger,shan,stallion,pitbull,letmein2,roberto,ready,april,palmer,ming,shadow1,audrey,chong,clitoris,wang,shirley,jackoff,bluesky,sundance,renegade,hollywoo,151515,bernard,wolfman,soldier,picture,pierre,ling,goddess,manager,nikita,sweety,titans,hang,fang,ficken,niners,bottom,bubble,hello123,ibanez,webster,sweetpea,stocking,323232,tornado,lindsey,content,bruce,buck,aragorn,griffin,chen,campbell,trojan,christop,newman,wayne,tina,rockstar,father,geronimo,pascal,crimson,brooks,hector,penny,anna,camera,chandler,fatcat,lovelove,cody,cunts,waters,stimpy,finger,cindy,wheels,viper1,latin,robin,greenday,987654321,creampie,brendan,hiphop,willy,snapper,funtime,duck,trombone,adult,cotton,cookies,kaiser,mulder,westham,latino,jeep,ravens,aurora,drizzt,madness,energy,kinky,314159,sophia,stefan,slick,rocker,55555555,freeman,french,mongoose,speed,dddddd,hong,henry,hungry,yang,catdog,cheng,ghost,gogogo,randy,tottenha,curious,butterfl,mission,january,singer,sherman,shark,techno,lancer,lalala,autumn,chichi,orion,trixie,clifford,delta,bobbob,bomber,holden,kang,kiss,1968,spunky,liquid,mary,beagle,granny,network,bond,kkkkkk,millie,1973,biggie,beetle,teacher,susan,toronto,anakin,genius,dream,dang,bush".split(","))
globals.activeHandler = (new CommandHandler).init((new LocalHandler).init)
globals.objects = [activeHandler]
if len(params) then
    if params[0] != md5(securityPassword + current_date) then exit("Invalid token!")
    if len(params) >= 2 then
        ret = activeHandler.executeCommand(params[1:].join(" "))
        gco.ret = ret
        exit(ret + "")
    end if
else
    password = user_input("Password: ", 1)
    if password != securityPassword then exit("Invalid password!")
end if
while true
    cmd = user_input(prompt(activeHandler.objectHandler), 0, 0, 1)
    ret = activeHandler.executeCommand(cmd)
    print ret
end while